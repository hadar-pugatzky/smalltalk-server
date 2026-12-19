import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Attachment } from '../../shared/schemas/attachment.schema';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { User } from '../../shared/schemas/user.schema';
import { CorpusChat, Person } from '../../shared/types/client-shapes.types';
import { ChatLookup, compareMessages, toCorpusChat } from '../../shared/utils/chat-shape.util';
import { localIso } from '../../shared/utils/display-labels.util';
import { ChatroomList, ChatSummaries, ChatSummary, MessageRecord, MessageRecords } from './types/chat-record.types';
import { toPerson, uniqueObjectIds } from './utils/person.util';

type SenderRecord = { _id: Types.ObjectId; display_name: string; original_id: string };

/** A chat without its messages and files. */
function toSummary(chat: CorpusChat): ChatSummary {
  const summary: Partial<CorpusChat> = { ...chat };
  delete summary.days;
  delete summary.gallery;
  return summary as ChatSummary;
}

/**
 * TEMPORARY: chats and messages in the client's display shapes, for `POST /search` only. Goes away with it, when
 * `/complex-search` replaces it.
 */
@Injectable()
export class ChatRecordService {
  public constructor(
    @InjectModel(ChatRoom.name, WATSON_CONNECTION) private readonly _chatRoomModel: Model<ChatRoom>,
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
    @InjectModel(Attachment.name, WATSON_CONNECTION) private readonly _attachmentModel: Model<Attachment>,
    @InjectModel(User.name, WATSON_CONNECTION) private readonly _userModel: Model<User>,
  ) {}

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
      this._people(isWithMembers ? [...memberIds, ...senderIds] : senderIds, token),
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

  /**
   * The people with these ids: named from `users`, or else from the newest visible message they sent
   * (`from.display_name`). Ids the user may not see (no visible message, not in `users`) are left out.
   */
  private async _people(ids: string[], token: FullVerifiedToken): Promise<Record<string, Person>> {
    const objectIds = uniqueObjectIds(ids);
    if (!objectIds.length) {
      return {};
    }
    const [users, senders] = await Promise.all([
      this._userModel
        .find({ _id: { $in: objectIds } })
        .lean<User[]>()
        .exec(),
      this._messageModel
        .aggregate<SenderRecord>([
          { $match: { 'from.user_id': { $in: objectIds }, ...allowedAppsFilter(token) } },
          { $sort: { sent_datetime: -1 } },
          {
            $group: {
              _id: '$from.user_id',
              display_name: { $first: '$from.display_name' },
              original_id: { $first: '$from.original_id' },
            },
          },
        ])
        .exec(),
    ]);
    const fromSenders = Object.fromEntries(
      senders.map((sender) => {
        const id = sender._id.toHexString();
        return [id, toPerson(id, sender.display_name, sender.original_id)];
      }),
    );
    const fromUsers = Object.fromEntries(
      users.map((user) => {
        const id = user._id.toHexString();
        return [id, toPerson(id, user.display_name, user.original_id)];
      }),
    );
    return { ...fromSenders, ...fromUsers };
  }
}
