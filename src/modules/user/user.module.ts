import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { ChatRoom, CHAT_ROOM_SCHEMA } from '../../shared/schemas/chat-room.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { User, USER_SCHEMA } from '../../shared/schemas/user.schema';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: User.name, schema: USER_SCHEMA },
        { name: ChatRoom.name, schema: CHAT_ROOM_SCHEMA },
        { name: Message.name, schema: MESSAGE_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
  ],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
