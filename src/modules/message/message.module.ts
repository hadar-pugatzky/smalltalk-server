import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application, APPLICATION_SCHEMA } from '../../shared/schemas/application.schema';
import { Attachment, ATTACHMENT_SCHEMA } from '../../shared/schemas/attachment.schema';
import { ChatRoom, CHAT_ROOM_SCHEMA } from '../../shared/schemas/chat-room.schema';
import { MESSAGE_READ_SCHEMA, MessageRead } from '../../shared/schemas/message-read.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { MessageController } from './message.controller';
import { MessageService } from './message.service';
import { MessageShapeService } from './message-shape.service';
import { TranslationService } from './translation.service';

/** Messages, their read receipts and translation. Exports the Message shape builder for the other modules. */
@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Message.name, schema: MESSAGE_SCHEMA },
        { name: Attachment.name, schema: ATTACHMENT_SCHEMA },
        { name: ChatRoom.name, schema: CHAT_ROOM_SCHEMA },
        { name: Application.name, schema: APPLICATION_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
    MongooseModule.forFeature([{ name: MessageRead.name, schema: MESSAGE_READ_SCHEMA }], TAVOR_CONNECTION),
  ],
  controllers: [MessageController],
  providers: [MessageService, MessageShapeService, TranslationService],
  exports: [MessageShapeService],
})
export class MessageModule {}
