import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Attachment } from '../../shared/schemas/attachment.schema';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { ListedAttachmentDto } from './dto/attachment.dto';
import { toObjectId } from '../../shared/utils/query-filter.util';
import { retrievalStatus, toAttachmentDto } from '../../shared/utils/wire-shape.util';
import { MessageShapeService } from '../message/message-shape.service';
import { FILE_UNAVAILABLE, MEDIA_EXTENSIONS } from './consts/attachment.consts';
import { AttachmentActionResult, AttachmentGroup, RequestAllResult } from './types/attachment-list.types';

/** Files, read from Watson. Attachments have no application, so they are always reached through an allowed chatroom. */
@Injectable()
export class AttachmentService {
  public constructor(
    @InjectModel(Attachment.name, WATSON_CONNECTION) private readonly _attachmentModel: Model<Attachment>,
    @InjectModel(ChatRoom.name, WATSON_CONNECTION) private readonly _chatRoomModel: Model<ChatRoom>,
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
    private readonly _messageShapeService: MessageShapeService,
  ) {}

  /** How many media files (see `MEDIA_EXTENSIONS`) the chatroom has, as a string. */
  public async mediaCount(chatroomId: string, token: FullVerifiedToken): Promise<string> {
    const roomId = await this._visibleRoomId(chatroomId, token);
    const count = roomId
      ? await this._attachmentModel.countDocuments({ chatroom_id: roomId, ...this._groupFilter('media') }).exec()
      : 0;
    return String(count);
  }

  /** The chatroom's files, newest first, each with its message; `limit` 0 = all. */
  public async getAll(
    chatroomId: string,
    group: AttachmentGroup,
    skip: number,
    limit: number,
    token: FullVerifiedToken,
  ): Promise<ListedAttachmentDto[]> {
    const roomId = await this._visibleRoomId(chatroomId, token);
    if (!roomId) {
      return [];
    }
    const attachments = await this._attachmentModel
      .find({ chatroom_id: roomId, ...this._groupFilter(group) })
      .sort({ creation_time: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean<Attachment[]>()
      .exec();
    const messages = await this._messageModel
      .find({ _id: { $in: attachments.map((attachment) => attachment.msg_id) }, ...allowedAppsFilter(token) })
      .lean<Message[]>()
      .exec();
    const messageDtos = await this._messageShapeService.toDtos(messages, token);
    const messageById = new Map(messageDtos.map((message) => [message.id, message]));
    return attachments.map((attachment) => {
      const message = messageById.get(attachment.msg_id.toHexString());
      return { ...toAttachmentDto(attachment), ...(message ? { msg: message } : {}) };
    });
  }

  /**
   * The file itself. Files live in S3, which this server has no access to, so a visible file is "not available" too.
   * Unlike the API reference (a public route) this one needs a signed-in user who may see the chatroom.
   */
  public async getFile(attachmentId: string, token: FullVerifiedToken): Promise<never> {
    await this._visibleAttachment(attachmentId, token);
    throw new NotFoundException(FILE_UNAVAILABLE);
  }

  /** Stand-in for the retrieval queue: answers like it, but nothing is sent anywhere. */
  public async request(attachmentId: string | undefined, token: FullVerifiedToken): Promise<AttachmentActionResult> {
    if (!attachmentId) {
      return 'missing_id_error';
    }
    const attachment = await this._visibleAttachment(attachmentId, token);
    if (!attachment) {
      return 'not_found';
    }
    const status = retrievalStatus(attachment);
    if (status === 'download') {
      return 'download';
    }
    return status === 'request' ? { attachmentId, status: 'sent' } : 'disable';
  }

  /** Asks for every file of the chatroom that was not collected yet (same stand-in as `request`). */
  public async requestAll(chatroomId: string, token: FullVerifiedToken): Promise<RequestAllResult> {
    const roomId = await this._visibleRoomId(chatroomId, token);
    const attachments = roomId
      ? await this._attachmentModel.find({ chatroom_id: roomId }).lean<Attachment[]>().exec()
      : [];
    const results = attachments
      .filter((attachment) => retrievalStatus(attachment) === 'request')
      .map((attachment) => ({ attachmentId: attachment.attachment_id, status: 'sent' as const }));
    return { total: results.length, results };
  }

  private _groupFilter(group: AttachmentGroup): Record<string, unknown> {
    if (group === 'all') {
      return {};
    }
    /* extensions are compared without case, as the collector may write `JPG` */
    const mediaPattern = { $regex: `^(${MEDIA_EXTENSIONS.join('|')})$`, $options: 'i' };
    return { file_extension: group === 'media' ? mediaPattern : { $not: mediaPattern } };
  }

  private async _visibleRoomId(chatroomId: string, token: FullVerifiedToken): Promise<Types.ObjectId | null> {
    const roomId = toObjectId(chatroomId);
    const room = roomId
      ? await this._chatRoomModel
          .findOne({ _id: roomId, ...allowedAppsFilter(token) }, { _id: 1 })
          .lean<ChatRoom>()
          .exec()
      : null;
    return room?._id ?? null;
  }

  /** By `attachment_id` (the id the API exposes) or `_id`, when its chatroom is visible. */
  private async _visibleAttachment(attachmentId: string, token: FullVerifiedToken): Promise<Attachment | null> {
    const objectId = toObjectId(attachmentId);
    const attachment = await this._attachmentModel
      .findOne({ $or: [{ attachment_id: attachmentId }, ...(objectId ? [{ _id: objectId }] : [])] })
      .lean<Attachment>()
      .exec();
    if (!attachment) {
      return null;
    }
    const roomId = await this._visibleRoomId(attachment.chatroom_id.toHexString(), token);
    return roomId ? attachment : null;
  }
}
