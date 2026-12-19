import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Attachment, ATTACHMENT_SCHEMA } from '../../shared/schemas/attachment.schema';
import { ChatRoom, CHAT_ROOM_SCHEMA } from '../../shared/schemas/chat-room.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { User, USER_SCHEMA } from '../../shared/schemas/user.schema';
import { MessageModule } from '../message/message.module';
import { ChatRecordService } from './chat-record.service';
import { ChatroomController } from './chatroom.controller';
import { ChatroomService } from './chatroom.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: ChatRoom.name, schema: CHAT_ROOM_SCHEMA },
        { name: Message.name, schema: MESSAGE_SCHEMA },
        { name: Attachment.name, schema: ATTACHMENT_SCHEMA },
        { name: User.name, schema: USER_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
    MessageModule,
  ],
  controllers: [ChatroomController],
  providers: [ChatroomService, ChatRecordService],
  exports: [ChatRecordService],
})
export class ChatroomModule {}
