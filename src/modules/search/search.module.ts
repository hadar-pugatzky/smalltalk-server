import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { VECTAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Attachment, ATTACHMENT_SCHEMA } from '../../shared/schemas/attachment.schema';
import { Capsule, CAPSULE_SCHEMA } from '../../shared/schemas/capsule.schema';
import { ChatRoom, CHAT_ROOM_SCHEMA } from '../../shared/schemas/chat-room.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { ChatroomModule } from '../chatroom/chatroom.module';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Message.name, schema: MESSAGE_SCHEMA },
        { name: ChatRoom.name, schema: CHAT_ROOM_SCHEMA },
        { name: Attachment.name, schema: ATTACHMENT_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
    MongooseModule.forFeature([{ name: Capsule.name, schema: CAPSULE_SCHEMA }], VECTAVOR_CONNECTION),
    ChatroomModule,
  ],
  controllers: [SearchController],
  providers: [SearchService],
})
export class SearchModule {}
