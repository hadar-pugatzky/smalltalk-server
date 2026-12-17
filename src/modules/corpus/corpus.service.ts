import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CorpusDto } from './types/corpus.types';
import { assembleCorpus } from './utils/corpus-assemble.util';
import { localIso } from '../../shared/utils/display-labels.util';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application } from '../../shared/schemas/application.schema';
import { Attachment } from '../../shared/schemas/attachment.schema';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { User } from '../../shared/schemas/user.schema';

/**
 * Builds the `/api/v1/bootstrap` payload: a temporary bridge that keeps the client working while it moves to
 * per-resource endpoints. Read on every request (the collector writes all the time), limited to the user's allowed apps.
 */
@Injectable()
export class CorpusService {
  public constructor(
    @InjectModel(Application.name, WATSON_CONNECTION)
    private readonly _applications: Model<Application>,
    @InjectModel(ChatRoom.name, WATSON_CONNECTION)
    private readonly _chatrooms: Model<ChatRoom>,
    @InjectModel(Message.name, WATSON_CONNECTION)
    private readonly _messages: Model<Message>,
    @InjectModel(Attachment.name, WATSON_CONNECTION)
    private readonly _attachments: Model<Attachment>,
    @InjectModel(User.name, WATSON_CONNECTION)
    private readonly _users: Model<User>,
  ) {}

  public async getCorpus(token: FullVerifiedToken): Promise<CorpusDto> {
    const [applications, chatrooms] = await Promise.all([
      this._applications.find(allowedAppsFilter(token, '_id')).lean<Application[]>().exec(),
      this._chatrooms.find(allowedAppsFilter(token)).lean<ChatRoom[]>().exec(),
    ]);
    const chatroomIds = chatrooms.map((chatroom) => chatroom._id);
    const [messages, attachments] = await Promise.all([
      this._messages
        .find({ 'to.chat_room_id': { $in: chatroomIds }, ...allowedAppsFilter(token) })
        .lean<Message[]>()
        .exec(),
      this._attachments
        .find({ chatroom_id: { $in: chatroomIds } })
        .lean<Attachment[]>()
        .exec(),
    ]);
    const userIds = [
      ...chatrooms.flatMap((chatroom) => chatroom.all_users ?? []),
      ...messages.map((message) => message.from.user_id),
    ];
    const users = await this._users
      .find({ _id: { $in: userIds } })
      .lean<User[]>()
      .exec();
    return assembleCorpus({ applications, users, chatrooms, messages, attachments, todayIso: localIso(new Date()) });
  }
}
