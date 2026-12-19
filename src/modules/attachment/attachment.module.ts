import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Attachment, ATTACHMENT_SCHEMA } from '../../shared/schemas/attachment.schema';
import { ChatRoom, CHAT_ROOM_SCHEMA } from '../../shared/schemas/chat-room.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { MessageModule } from '../message/message.module';
import { AttachmentActionsController } from './attachment-actions.controller';
import { AttachmentController } from './attachment.controller';
import { AttachmentService } from './attachment.service';
import { S3Controller } from './s3.controller';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Attachment.name, schema: ATTACHMENT_SCHEMA },
        { name: ChatRoom.name, schema: CHAT_ROOM_SCHEMA },
        { name: Message.name, schema: MESSAGE_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
    MessageModule,
  ],
  controllers: [AttachmentController, AttachmentActionsController, S3Controller],
  providers: [AttachmentService],
})
export class AttachmentModule {}
