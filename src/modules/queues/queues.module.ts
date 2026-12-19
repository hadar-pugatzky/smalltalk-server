import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application, APPLICATION_SCHEMA } from '../../shared/schemas/application.schema';
import { Queue, QUEUE_SCHEMA } from '../../shared/schemas/queue.schema';
import { QueuesController } from './queues.controller';
import { QueuesService } from './queues.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Queue.name, schema: QUEUE_SCHEMA }], TAVOR_CONNECTION),
    MongooseModule.forFeature([{ name: Application.name, schema: APPLICATION_SCHEMA }], WATSON_CONNECTION),
  ],
  controllers: [QueuesController],
  providers: [QueuesService],
})
export class QueuesModule {}
