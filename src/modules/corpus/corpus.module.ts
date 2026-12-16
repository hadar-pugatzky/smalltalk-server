import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CorpusController } from './corpus.controller';
import { CorpusService } from './corpus.service';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application, APPLICATION_SCHEMA } from '../../shared/schemas/application.schema';
import { Attachment, ATTACHMENT_SCHEMA } from '../../shared/schemas/attachment.schema';
import { ChatRoom, CHAT_ROOM_SCHEMA } from '../../shared/schemas/chat-room.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { User, USER_SCHEMA } from '../../shared/schemas/user.schema';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Application.name, schema: APPLICATION_SCHEMA },
        { name: ChatRoom.name, schema: CHAT_ROOM_SCHEMA },
        { name: Message.name, schema: MESSAGE_SCHEMA },
        { name: Attachment.name, schema: ATTACHMENT_SCHEMA },
        { name: User.name, schema: USER_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
  ],
  controllers: [CorpusController],
  providers: [CorpusService],
})
export class CorpusModule {}
