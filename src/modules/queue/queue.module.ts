import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Queue, QUEUE_SCHEMA } from '../../shared/schemas/queue.schema';
import { QueueSeen, QUEUE_SEEN_SCHEMA } from '../../shared/schemas/queue-seen.schema';
import { QueueController } from './queue.controller';
import { QueueService } from './queue.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Queue.name, schema: QUEUE_SCHEMA },
        { name: QueueSeen.name, schema: QUEUE_SEEN_SCHEMA },
      ],
      TAVOR_CONNECTION,
    ),
  ],
  controllers: [QueueController],
  providers: [QueueService],
})
export class QueueModule {}
