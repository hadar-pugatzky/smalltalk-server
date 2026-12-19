import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application } from '../../shared/schemas/application.schema';
import { Attachment } from '../../shared/schemas/attachment.schema';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { FullMessageDto, MessageDto } from './dto/message.dto';
import { MessageLookup, toApplicationDto, toChatroomDto, toMessageDto } from '../../shared/utils/wire-shape.util';

function byId<T extends { _id: Types.ObjectId }>(documents: T[]): Map<string, T> {
  return new Map(documents.map((document) => [document._id.toHexString(), document]));
}

/** Turns Watson messages into the API's Message shape: files, chatroom name and the replied-to message included. */
@Injectable()
export class MessageShapeService {
  public constructor(
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
    @InjectModel(Attachment.name, WATSON_CONNECTION) private readonly _attachmentModel: Model<Attachment>,
    @InjectModel(ChatRoom.name, WATSON_CONNECTION) private readonly _chatRoomModel: Model<ChatRoom>,
    @InjectModel(Application.name, WATSON_CONNECTION) private readonly _applicationModel: Model<Application>,
  ) {}

  /** In the order given. `messages` must already be limited to what the user may see. */
  public async toDtos(messages: Message[], token: FullVerifiedToken): Promise<MessageDto[]> {
    const lookup = await this._lookup(messages, token);
    return messages.map((message) => toMessageDto(message, lookup));
  }

  /** Like `toDtos`, with the application and the chatroom as objects. */
  public async toFullDtos(messages: Message[], token: FullVerifiedToken): Promise<FullMessageDto[]> {
    const applicationIds = [...new Set(messages.map((message) => message.application.toHexString()))];
    const [lookup, applications] = await Promise.all([
      this._lookup(messages, token),
      this._applicationModel
        .find({ _id: { $in: applicationIds.map((id) => new Types.ObjectId(id)) } })
        .lean<Application[]>()
        .exec(),
    ]);
    const applicationById = byId(applications);
    return messages.map((message) => {
      const application = applicationById.get(message.application.toHexString());
      const room = lookup.roomById.get(message.to.chat_room_id.toHexString());
      return {
        ...toMessageDto(message, lookup),
        application: application ? toApplicationDto(application) : null,
        chatroom: room ? toChatroomDto(room) : null,
      };
    });
  }

  private async _lookup(messages: Message[], token: FullVerifiedToken): Promise<MessageLookup> {
    if (!messages.length) {
      return { roomById: new Map(), attachmentById: new Map(), parentById: new Map() };
    }
    const parentIds = messages.flatMap((message) => (message.parent_message ? [message.parent_message] : []));
    const parents = parentIds.length
      ? await this._messageModel
          .find({ _id: { $in: parentIds }, ...allowedAppsFilter(token) })
          .lean<Message[]>()
          .exec()
      : [];
    const involved = [...messages, ...parents];
    const roomIds = [...new Set(involved.map((message) => message.to.chat_room_id.toHexString()))];
    const attachmentIds = involved.flatMap((message) => message.attachments ?? []);
    const [rooms, attachments] = await Promise.all([
      this._chatRoomModel
        .find({ _id: { $in: roomIds.map((id) => new Types.ObjectId(id)) }, ...allowedAppsFilter(token) })
        .lean<ChatRoom[]>()
        .exec(),
      attachmentIds.length
        ? this._attachmentModel
            .find({ _id: { $in: attachmentIds } })
            .lean<Attachment[]>()
            .exec()
        : Promise.resolve([] as Attachment[]),
    ]);
    return { roomById: byId(rooms), attachmentById: byId(attachments), parentById: byId(parents) };
  }
}
