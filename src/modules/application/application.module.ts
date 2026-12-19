import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application, APPLICATION_SCHEMA } from '../../shared/schemas/application.schema';
import { Message, MESSAGE_SCHEMA } from '../../shared/schemas/message.schema';
import { MessageModule } from '../message/message.module';
import { PinnedModule } from '../pinned/pinned.module';
import { ApplicationController } from './application.controller';
import { ApplicationService } from './application.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Application.name, schema: APPLICATION_SCHEMA },
        { name: Message.name, schema: MESSAGE_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
    MessageModule,
    PinnedModule,
  ],
  controllers: [ApplicationController],
  providers: [ApplicationService],
})
export class ApplicationModule {}
