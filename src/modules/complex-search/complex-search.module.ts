import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { ChatRoom, CHAT_ROOM_SCHEMA } from '../../shared/schemas/chat-room.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { User, USER_SCHEMA } from '../../shared/schemas/user.schema';
import { MessageModule } from '../message/message.module';
import { BackgroundSearchService } from './background-search.service';
import { ComplexSearchController } from './complex-search.controller';
import { ComplexSearchService } from './complex-search.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Message.name, schema: MESSAGE_SCHEMA },
        { name: ChatRoom.name, schema: CHAT_ROOM_SCHEMA },
        { name: User.name, schema: USER_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
    MessageModule,
  ],
  controllers: [ComplexSearchController],
  providers: [ComplexSearchService, BackgroundSearchService],
})
export class ComplexSearchModule {}
