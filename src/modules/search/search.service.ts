import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppIds } from '../../shared/auth/utils/allowed-apps.util';
import { VECTAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Attachment } from '../../shared/schemas/attachment.schema';
import { Capsule } from '../../shared/schemas/capsule.schema';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { ChatRecordService } from '../chatroom/chat-record.service';
import { SEARCH_DEFAULT_LIMIT, SEARCH_MAX_LIMIT } from './consts/search.consts';
import { MessageFilter, SearchRequest, SearchResult } from './types/search.types';
import {
  FilterLookups,
  allOf,
  contentFilter,
  dateRangeFilter,
  escapeRegex,
  extensionsOfKind,
  toObjectIds,
  treeFilter,
  treeReferences,
} from './utils/search-filter.util';

/**
 * Message search for the client's four searches (see `SearchType`). Every search is limited to the user's allowed
 * applications and to the request's date range, then narrowed by its own scope (apps, contact, chat) and query.
 * Read on every request, nothing cached.
 */
@Injectable()
export class SearchService {
  public constructor(
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messages: Model<Message>,
    @InjectModel(ChatRoom.name, WATSON_CONNECTION) private readonly _chatrooms: Model<ChatRoom>,
    @InjectModel(Attachment.name, WATSON_CONNECTION) private readonly _attachments: Model<Attachment>,
    @InjectModel(Capsule.name, VECTAVOR_CONNECTION) private readonly _capsules: Model<Capsule>,
    private readonly _chatRecordService: ChatRecordService,
  ) {}

  public async search(token: FullVerifiedToken, request: SearchRequest): Promise<SearchResult> {
    const filter = await this._buildFilter(token, request);
    const skip = Math.max(0, request.skip ?? 0);
    const limit = Math.min(SEARCH_MAX_LIMIT, Math.max(1, request.limit ?? SEARCH_DEFAULT_LIMIT));
    const [messages, total] = await Promise.all([
      this._messages.find(filter).sort({ sent_datetime: -1, _id: -1 }).skip(skip).limit(limit).lean<Message[]>().exec(),
      this._messages.countDocuments(filter).exec(),
    ]);
    const [{ records, people: messagePeople }, { chats, people: chatPeople }] = await Promise.all([
      this._chatRecordService.messageRecords(messages, token),
      this._chatRecordService.summariesByIds(
        messages.map((message) => message.to.chat_room_id.toHexString()),
        token,
      ),
    ]);
    const recordById = new Map(records.map((record) => [record.id, record]));
    return {
      items: messages.flatMap((message) => {
        const record = recordById.get(message._id.toHexString());
        return record
          ? [
              {
                id: record.id,
                chatId: message.to.chat_room_id.toHexString(),
                sentAt: message.sent_datetime.toISOString(),
                day: record.day,
                message: record.message,
              },
            ]
          : [];
      }),
      total,
      chats,
      people: { ...chatPeople, ...messagePeople },
    };
  }

  private async _buildFilter(token: FullVerifiedToken, request: SearchRequest): Promise<MessageFilter> {
    const applications = this._applications(token, request.appIds);
    const [scope, lookups] = await Promise.all([this._scopeFilter(applications, request), this._lookups(request)]);
    const queryFilter = request.tree
      ? treeFilter(request.tree, lookups)
      : request.text
        ? contentFilter(request.text)
        : {};
    return allOf([
      { application: { $in: applications } },
      dateRangeFilter(request.dateRange),
      scope,
      request.chatIds?.length ? { 'to.chat_room_id': { $in: toObjectIds(request.chatIds) } } : {},
      request.senderIds?.length ? { 'from.user_id': { $in: toObjectIds(request.senderIds) } } : {},
      queryFilter,
    ]);
  }

  /** The allowed applications, narrowed to the requested ones (never widened). */
  private _applications(token: FullVerifiedToken, appIds: string[] | null | undefined): Types.ObjectId[] {
    const allowed = allowedAppIds(token);
    if (!appIds) {
      return allowed;
    }
    const requested = new Set(appIds);
    return allowed.filter((id) => requested.has(id.toHexString()));
  }

  /** `chatSearch`: one chat; `combinedSearchQuery`: the contact's chats in the searched applications. */
  private async _scopeFilter(applications: Types.ObjectId[], request: SearchRequest): Promise<MessageFilter> {
    if (request.type === 'chatSearch') {
      return { 'to.chat_room_id': { $in: toObjectIds([request.chatId ?? '']) } };
    }
    if (request.type === 'combinedSearchQuery') {
      const rooms = await this._chatrooms
        .find(
          { application: { $in: applications }, all_users: { $in: toObjectIds([request.contactId ?? '']) } },
          { _id: 1 },
        )
        .lean<Pick<ChatRoom, '_id'>[]>()
        .exec();
      return { 'to.chat_room_id': { $in: rooms.map((room) => room._id) } };
    }
    return {};
  }

  /** Capsule terms and attachment-kind message ids the tree refers to. */
  private async _lookups(request: SearchRequest): Promise<FilterLookups> {
    const { capsuleIds, kinds } = treeReferences(request.tree);
    const [capsules, kindEntries] = await Promise.all([
      capsuleIds.length
        ? this._capsules
            .find({ originId: { $in: capsuleIds } }, { _id: 0, originId: 1, terms: 1 })
            .lean<Pick<Capsule, 'originId' | 'terms'>[]>()
            .exec()
        : Promise.resolve([]),
      Promise.all(kinds.map(async (kind) => [kind, await this._messageIdsOfKind(kind)] as const)),
    ]);
    return {
      capsuleTerms: new Map(capsules.map((capsule) => [capsule.originId, capsule.terms ?? []])),
      messageIdsByKind: new Map(kindEntries),
    };
  }

  private async _messageIdsOfKind(kind: string): Promise<Types.ObjectId[]> {
    const extensions = extensionsOfKind(kind);
    if (!extensions.length) {
      return [];
    }
    const attachments = await this._attachments
      .find(
        { file_extension: { $regex: `^\\.?(${extensions.map(escapeRegex).join('|')})$`, $options: 'i' } },
        { msg_id: 1 },
      )
      .lean<Pick<Attachment, 'msg_id'>[]>()
      .exec();
    return attachments.map((attachment) => attachment.msg_id);
  }
}
