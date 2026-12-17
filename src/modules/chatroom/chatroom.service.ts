import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Attachment } from '../../shared/schemas/attachment.schema';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { CorpusChat } from '../../shared/types/client-shapes.types';
import { ChatLookup, compareMessages, toCorpusChat } from '../../shared/utils/chat-shape.util';
import { localIso } from '../../shared/utils/display-labels.util';
import { appScopeFilter } from '../user/utils/person.util';
import { UserService } from '../user/user.service';
import {
  CHATROOM_NOT_FOUND,
  MESSAGE_NOT_FOUND,
  MESSAGE_PAGE_DEFAULT_LIMIT,
  MESSAGE_PAGE_MAX_LIMIT,
} from './consts/chatroom.consts';
import {
  ChatGallery,
  ChatroomList,
  ChatroomOne,
  ChatSummaries,
  ChatSummary,
  MessagePage,
  MessageRecord,
  MessageRecords,
} from './types/chatroom.types';

/** A chat without its messages and files. */
function toSummary(chat: CorpusChat): ChatSummary {
  const summary: Partial<CorpusChat> = { ...chat };
  delete summary.days;
  delete summary.gallery;
  return summary as ChatSummary;
}

/** `count` messages next to `cursor` (or the newest, without one), plus whether more lie beyond them. */
type Slice = { messages: Message[]; hasMore: boolean };

/** Chat rooms and their messages, read from Watson. A room the user may not see is a 404. */
@Injectable()
export class ChatroomService {
  public constructor(
    @InjectModel(ChatRoom.name, WATSON_CONNECTION) private readonly _chatRoomModel: Model<ChatRoom>,
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
    @InjectModel(Attachment.name, WATSON_CONNECTION) private readonly _attachmentModel: Model<Attachment>,
    private readonly _userService: UserService,
  ) {}

  /** The visible chats in the scope, newest first; with a range, only chats with a message in it. */
  public async getAll(
    userId: string | undefined,
    appIds: string[] | undefined,
    from: string | undefined,
    to: string | undefined,
    token: FullVerifiedToken,
  ): Promise<ChatroomList> {
    const rooms = await this._chatRoomModel
      .find({ ...appScopeFilter(appIds, token), ...(userId ? { all_users: new Types.ObjectId(userId) } : {}) })
      .sort({ latest_message_datetime: -1, _id: 1 })
      .lean<ChatRoom[]>()
      .exec();
    const inRange =
      from || to
        ? await this._userService.roomActivity(
            rooms.map((room) => room._id),
            from,
            to,
            token,
          )
        : null;
    const visibleRooms = inRange ? rooms.filter((room) => inRange.has(room._id.toHexString())) : rooms;
    return this._summaries(visibleRooms, userId, token);
  }

  public async countByApp(token: FullVerifiedToken): Promise<Record<string, number>> {
    const groups = await this._chatRoomModel
      .aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: appScopeFilter(undefined, token) },
        { $group: { _id: '$application', count: { $sum: 1 } } },
      ])
      .exec();
    return Object.fromEntries(groups.map((group) => [group._id.toHexString(), group.count]));
  }

  public async getOne(id: string, userId: string | undefined, token: FullVerifiedToken): Promise<ChatroomOne> {
    const room = await this._room(id, token);
    const { chats, people } = await this._summaries([room], userId, token);
    return { chat: chats[0], people };
  }

  /** One page of the room's messages, grouped in local days, oldest first. */
  public async getMessages(
    id: string,
    ownerId: string | undefined,
    before: string | undefined,
    after: string | undefined,
    around: string | undefined,
    limit: number | undefined,
    token: FullVerifiedToken,
  ): Promise<MessagePage> {
    const room = await this._room(id, token);
    const count = Math.min(limit ?? MESSAGE_PAGE_DEFAULT_LIMIT, MESSAGE_PAGE_MAX_LIMIT);
    const page = await this._page(room._id, before, after, around, count, token);
    const parentIds = page.messages.flatMap((message) => (message.parent_message ? [message.parent_message] : []));
    const parents = parentIds.length
      ? await this._messageModel
          .find({ _id: { $in: parentIds }, ...allowedAppsFilter(token) })
          .lean<Message[]>()
          .exec()
      : [];
    const lookup = await this._lookup(room, page.messages, [...page.messages, ...parents], ownerId ?? null, token);
    return {
      days: toCorpusChat(room, lookup).days,
      people: lookup.people,
      hasOlder: page.hasOlder,
      hasNewer: page.hasNewer,
    };
  }

  /** Every file sent in the room, in message order. */
  public async getGallery(id: string, token: FullVerifiedToken): Promise<ChatGallery> {
    const room = await this._room(id, token);
    const messages = await this._messageModel
      .find({ 'to.chat_room_id': room._id, 'attachments.0': { $exists: true }, ...allowedAppsFilter(token) })
      .lean<Message[]>()
      .exec();
    const sorted = [...messages].sort(compareMessages);
    const lookup = await this._lookup(room, sorted, sorted, null, token, false);
    return toCorpusChat(room, lookup).gallery;
  }

  /** Summaries of the given chats the user may see (others are left out), keyed by chat id. */
  public async summariesByIds(chatIds: string[], token: FullVerifiedToken): Promise<ChatSummaries> {
    const ids = [...new Set(chatIds)].filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    if (!ids.length) {
      return { chats: {}, people: {} };
    }
    const rooms = await this._chatRoomModel
      .find({ _id: { $in: ids }, ...allowedAppsFilter(token) })
      .lean<ChatRoom[]>()
      .exec();
    const { chats, people } = await this._summaries(rooms, undefined, token);
    return { chats: Object.fromEntries(chats.map((chat) => [chat.id, chat])), people };
  }

  /**
   * The given messages as the conversation renders them (no owner, so every message is "in"), each with its local day,
   * in the order given. Messages in rooms the user may not see are left out.
   */
  public async messageRecords(messages: Message[], token: FullVerifiedToken): Promise<MessageRecords> {
    if (!messages.length) {
      return { records: [], people: {} };
    }
    const roomIds = [...new Set(messages.map((message) => message.to.chat_room_id.toHexString()))];
    const parentIds = messages.flatMap((message) => (message.parent_message ? [message.parent_message] : []));
    const [rooms, parents] = await Promise.all([
      this._chatRoomModel
        .find({ _id: { $in: roomIds.map((id) => new Types.ObjectId(id)) }, ...allowedAppsFilter(token) })
        .lean<ChatRoom[]>()
        .exec(),
      parentIds.length
        ? this._messageModel
            .find({ _id: { $in: parentIds }, ...allowedAppsFilter(token) })
            .lean<Message[]>()
            .exec()
        : Promise.resolve([] as Message[]),
    ]);
    const lookup = await this._lookup(rooms, messages, [...messages, ...parents], null, token, false);
    const placed = new Map<string, MessageRecord>();
    rooms.forEach((room) =>
      toCorpusChat(room, lookup).days.forEach((day) =>
        day.msgs.forEach((message) =>
          placed.set(message.id, { id: message.id, day: { date: day.date, iso: day.iso }, message }),
        ),
      ),
    );
    const records = messages.flatMap((message) => placed.get(message._id.toHexString()) ?? []);
    return { records, people: lookup.people };
  }

  /** The room when the user may see it; 404 otherwise. */
  private async _room(id: string, token: FullVerifiedToken): Promise<ChatRoom> {
    const room = Types.ObjectId.isValid(id)
      ? await this._chatRoomModel
          .findOne({ _id: new Types.ObjectId(id), ...allowedAppsFilter(token) })
          .lean<ChatRoom>()
          .exec()
      : null;
    if (!room) {
      throw new NotFoundException(CHATROOM_NOT_FOUND);
    }
    return room;
  }

  /** Chat summaries (each built from its last message) and the people they mention. */
  private async _summaries(
    rooms: ChatRoom[],
    userId: string | undefined,
    token: FullVerifiedToken,
  ): Promise<ChatroomList> {
    if (!rooms.length) {
      return { chats: [], people: {} };
    }
    const lastMessages = await this._messageModel
      .aggregate<{ message: Message }>([
        { $match: { 'to.chat_room_id': { $in: rooms.map((room) => room._id) }, ...allowedAppsFilter(token) } },
        { $sort: { sent_datetime: -1, _id: -1 } },
        { $group: { _id: '$to.chat_room_id', message: { $first: '$$ROOT' } } },
      ])
      .exec();
    const messages = lastMessages.map((entry) => entry.message);
    const lookup = await this._lookup(rooms, messages, messages, userId ?? null, token);
    const chats = rooms.map((room) => toSummary(toCorpusChat(room, lookup)));
    return { chats, people: lookup.people };
  }

  /**
   * What `toCorpusChat` reads: each room's `messages` (oldest first), the messages replies point at, their files, the
   * people involved and whose messages are "out".
   */
  private async _lookup(
    rooms: ChatRoom | ChatRoom[],
    messages: Message[],
    referenced: Message[],
    ownerId: string | null,
    token: FullVerifiedToken,
    isWithMembers: boolean = true,
  ): Promise<ChatLookup> {
    const roomList = Array.isArray(rooms) ? rooms : [rooms];
    const attachmentIds = referenced.flatMap((message) => message.attachments ?? []);
    const memberIds = roomList.flatMap((room) => (room.all_users ?? []).map((userId) => userId.toHexString()));
    const senderIds = referenced.map((message) => message.from.user_id.toHexString());
    const [attachments, people] = await Promise.all([
      attachmentIds.length
        ? this._attachmentModel
            .find({ _id: { $in: attachmentIds } })
            .lean<Attachment[]>()
            .exec()
        : Promise.resolve([] as Attachment[]),
      this._userService.getPeople(isWithMembers ? [...memberIds, ...senderIds] : senderIds, token),
    ]);
    const messagesByRoom = new Map<string, Message[]>();
    [...messages].sort(compareMessages).forEach((message) => {
      const roomId = message.to.chat_room_id.toHexString();
      messagesByRoom.set(roomId, [...(messagesByRoom.get(roomId) ?? []), message]);
    });
    return {
      messagesByRoom,
      messageById: new Map(referenced.map((message) => [message._id.toHexString(), message])),
      attachmentById: new Map(attachments.map((attachment) => [attachment._id.toHexString(), attachment])),
      people,
      ownerByChat: new Map(ownerId ? roomList.map((room) => [room._id.toHexString(), ownerId]) : []),
      todayIso: localIso(new Date()),
    };
  }

  private async _page(
    roomId: Types.ObjectId,
    before: string | undefined,
    after: string | undefined,
    around: string | undefined,
    count: number,
    token: FullVerifiedToken,
  ): Promise<{ messages: Message[]; hasOlder: boolean; hasNewer: boolean }> {
    const base = { 'to.chat_room_id': roomId, ...allowedAppsFilter(token) };
    const cursorId = before ?? after ?? around;
    if (!cursorId) {
      const newest = await this._slice(base, null, count, 'older', true);
      return { messages: newest.messages, hasOlder: newest.hasMore, hasNewer: false };
    }
    const cursor = await this._messageModel
      .findOne({ _id: new Types.ObjectId(cursorId), ...base })
      .lean<Message>()
      .exec();
    if (!cursor) {
      throw new NotFoundException(MESSAGE_NOT_FOUND);
    }
    if (before) {
      const older = await this._slice(base, cursor, count, 'older', false);
      return { messages: older.messages, hasOlder: older.hasMore, hasNewer: true };
    }
    if (after) {
      const newer = await this._slice(base, cursor, count, 'newer', false);
      return { messages: newer.messages, hasOlder: true, hasNewer: newer.hasMore };
    }
    const half = Math.ceil(count / 2);
    const [older, newer] = await Promise.all([
      this._slice(base, cursor, half, 'older', true),
      this._slice(base, cursor, count - half, 'newer', false),
    ]);
    return { messages: [...older.messages, ...newer.messages], hasOlder: older.hasMore, hasNewer: newer.hasMore };
  }

  /** Up to `count` messages older or newer than `cursor` (oldest first); `isInclusive` keeps the cursor itself. */
  private async _slice(
    base: Record<string, unknown>,
    cursor: Message | null,
    count: number,
    direction: 'older' | 'newer',
    isInclusive: boolean,
  ): Promise<Slice> {
    if (count <= 0) {
      return { messages: [], hasMore: true };
    }
    const isOlder = direction === 'older';
    const position = cursor
      ? {
          $or: [
            { sent_datetime: { [isOlder ? '$lt' : '$gt']: cursor.sent_datetime } },
            {
              sent_datetime: cursor.sent_datetime,
              _id: { [isOlder ? (isInclusive ? '$lte' : '$lt') : isInclusive ? '$gte' : '$gt']: cursor._id },
            },
          ],
        }
      : {};
    const order = isOlder ? -1 : 1;
    const found = await this._messageModel
      .find({ ...base, ...position })
      .sort({ sent_datetime: order, _id: order })
      .limit(count + 1)
      .lean<Message[]>()
      .exec();
    const messages = found.slice(0, count).sort(compareMessages);
    return { messages, hasMore: found.length > count };
  }
}
