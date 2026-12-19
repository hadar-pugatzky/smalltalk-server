import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { MessageRead } from '../../shared/schemas/message-read.schema';
import { Message } from '../../shared/schemas/message.schema';
import { FullMessageDto, MessageDto } from './dto/message.dto';
import { toObjectId, windowFilter } from '../../shared/utils/query-filter.util';
import { MESSAGE_IDS_SEPARATOR } from './consts/message.consts';
import { MessageShapeService } from './message-shape.service';
import { HasMore, NeighborDirection, ReadsByMessage, UpdateReadsResult } from './types/message.types';

/**
 * Messages (read from Watson) and their read receipts (ours). Every query starts from the user's allowed apps, so a
 * chatroom or message they may not see gives `[]` / `null` / zero counts.
 */
@Injectable()
export class MessageService {
  public constructor(
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
    @InjectModel(MessageRead.name, TAVOR_CONNECTION) private readonly _messageReadModel: Model<MessageRead>,
    private readonly _messageShapeService: MessageShapeService,
  ) {}

  /** The chatroom's messages in the window, newest first. */
  public async getAll(
    chatRoomId: string,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    skip: number,
    limit: number,
    token: FullVerifiedToken,
  ): Promise<MessageDto[]> {
    const messages = await this._messageModel
      .find({ ...this._roomFilter(chatRoomId, token), ...windowFilter(fromDatetime, toDatetime) })
      .sort({ sent_datetime: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean<Message[]>()
      .exec();
    return this._messageShapeService.toDtos(messages, token);
  }

  /** The earliest messages in the window, oldest first. */
  public async getFirst(
    chatRoomId: string,
    fromDatetime: Date,
    toDatetime: Date,
    limit: number,
    token: FullVerifiedToken,
  ): Promise<MessageDto[]> {
    const messages = await this._messageModel
      .find({ ...this._roomFilter(chatRoomId, token), ...windowFilter(fromDatetime, toDatetime) })
      .sort({ sent_datetime: 1, _id: 1 })
      .limit(limit)
      .lean<Message[]>()
      .exec();
    return this._messageShapeService.toDtos(messages, token);
  }

  public async getLast(chatRoomId: string, token: FullVerifiedToken): Promise<MessageDto | null> {
    const [last] = await this.getAll(chatRoomId, undefined, undefined, 0, 1, token);
    return last ?? null;
  }

  /**
   * Up to `limit` messages right before or after `messageId` (itself left out), oldest first. `[]` when the message
   * is not in that chatroom and application.
   */
  public async getNeighbors(
    messageId: string,
    chatroomId: string,
    applicationId: string,
    direction: NeighborDirection,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    limit: number,
    token: FullVerifiedToken,
  ): Promise<MessageDto[]> {
    const roomFilter = {
      $and: [this._roomFilter(chatroomId, token), { application: new Types.ObjectId(applicationId) }],
    };
    const anchor = await this._messageModel
      .findOne({ _id: new Types.ObjectId(messageId), ...roomFilter })
      .lean<Message>()
      .exec();
    if (!anchor) {
      return [];
    }
    const isBefore = direction === 'before';
    const comparison = isBefore ? '$lt' : '$gt';
    const order = isBefore ? -1 : 1;
    const messages = await this._messageModel
      .find({
        ...roomFilter,
        ...windowFilter(fromDatetime, toDatetime),
        $or: [
          { sent_datetime: { [comparison]: anchor.sent_datetime } },
          { sent_datetime: anchor.sent_datetime, _id: { [comparison]: anchor._id } },
        ],
      })
      .sort({ sent_datetime: order, _id: order })
      .limit(limit)
      .lean<Message[]>()
      .exec();
    return this._messageShapeService.toDtos(isBefore ? messages.reverse() : messages, token);
  }

  /** How many messages lie before and after the window; an open end has none beyond it. */
  public async hasMore(
    chatRoomId: string,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    token: FullVerifiedToken,
  ): Promise<HasMore> {
    const roomFilter = this._roomFilter(chatRoomId, token);
    const [before, after] = await Promise.all([
      fromDatetime
        ? this._messageModel.countDocuments({ ...roomFilter, sent_datetime: { $lt: fromDatetime } }).exec()
        : 0,
      toDatetime ? this._messageModel.countDocuments({ ...roomFilter, sent_datetime: { $gt: toDatetime } }).exec() : 0,
    ]);
    return { before, after };
  }

  public async getFull(id: string, token: FullVerifiedToken): Promise<FullMessageDto | null> {
    const [message] = await this.getFullBatch([id], token);
    return message ?? null;
  }

  /** The messages the user may see among `ids`, in the order asked for. */
  public async getFullBatch(ids: string[], token: FullVerifiedToken): Promise<FullMessageDto[]> {
    const messages = await this._visibleMessages(ids, token);
    const messageById = new Map(messages.map((message) => [message._id.toHexString(), message]));
    const ordered = [...new Set(ids.map((id) => id.toLowerCase()))].flatMap((id) => messageById.get(id) ?? []);
    return this._messageShapeService.toFullDtos(ordered, token);
  }

  /** Marks the visible messages among `messageIds` as read by the user; the first read time stays. */
  public async updateReads(messageIds: string[], token: FullVerifiedToken): Promise<UpdateReadsResult> {
    const messages = await this._visibleMessages(messageIds, token);
    if (!messages.length) {
      return { success: true, insertedCount: 0, upsertedCount: 0 };
    }
    const readDatetime = new Date();
    const result = await this._messageReadModel.bulkWrite(
      messages.map((message) => ({
        updateOne: {
          filter: { messageId: message._id, appUserEmail: token.email },
          update: { $setOnInsert: { displayName: token.displayName, readDatetime } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    return { success: true, insertedCount: messages.length, upsertedCount: result.upsertedCount };
  }

  /** Who read each message. Unknown ids, and messages the user may not see, map to `[]`. */
  public async getReads(messageIds: string, token: FullVerifiedToken): Promise<ReadsByMessage> {
    const ids = [
      ...new Set(
        messageIds
          .split(MESSAGE_IDS_SEPARATOR)
          .map((id) => id.trim())
          .filter(Boolean),
      ),
    ];
    const messages = await this._visibleMessages(ids, token);
    const reads = await this._messageReadModel
      .find({ messageId: { $in: messages.map((message) => message._id) } })
      .sort({ readDatetime: 1 })
      .lean<MessageRead[]>()
      .exec();
    return Object.fromEntries(
      ids.map((id) => [
        id,
        reads
          .filter((read) => read.messageId.toHexString() === id.toLowerCase())
          .map(({ appUserEmail, displayName, readDatetime }) => ({ appUserEmail, displayName, readDatetime })),
      ]),
    );
  }

  private async _visibleMessages(ids: string[], token: FullVerifiedToken): Promise<Message[]> {
    const objectIds = ids.flatMap((id) => toObjectId(id) ?? []);
    if (!objectIds.length) {
      return [];
    }
    return this._messageModel
      .find({ _id: { $in: objectIds }, ...allowedAppsFilter(token) })
      .lean<Message[]>()
      .exec();
  }

  private _roomFilter(chatRoomId: string, token: FullVerifiedToken): Record<string, unknown> {
    return { 'to.chat_room_id': new Types.ObjectId(chatRoomId), ...allowedAppsFilter(token) };
  }
}
