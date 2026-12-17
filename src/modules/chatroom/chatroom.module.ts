import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Attachment, ATTACHMENT_SCHEMA } from '../../shared/schemas/attachment.schema';
import { ChatRoom, CHAT_ROOM_SCHEMA } from '../../shared/schemas/chat-room.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { UserModule } from '../user/user.module';
import { ChatroomController } from './chatroom.controller';
import { ChatroomService } from './chatroom.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: ChatRoom.name, schema: CHAT_ROOM_SCHEMA },
        { name: Message.name, schema: MESSAGE_SCHEMA },
        { name: Attachment.name, schema: ATTACHMENT_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
    UserModule,
  ],
  controllers: [ChatroomController],
  providers: [ChatroomService],
  exports: [ChatroomService],
})
export class ChatroomModule {}
