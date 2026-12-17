import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Alert, ALERT_SCHEMA } from '../../shared/schemas/alert.schema';
import { Queue, QUEUE_SCHEMA } from '../../shared/schemas/queue.schema';
import { SavedSearch, SAVED_SEARCH_SCHEMA } from '../../shared/schemas/saved-search.schema';
import { SavedSearchController } from './saved-search.controller';
import { SavedSearchService } from './saved-search.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: SavedSearch.name, schema: SAVED_SEARCH_SCHEMA },
        { name: Alert.name, schema: ALERT_SCHEMA },
        { name: Queue.name, schema: QUEUE_SCHEMA },
      ],
      TAVOR_CONNECTION,
    ),
  ],
  controllers: [SavedSearchController],
  providers: [SavedSearchService],
})
export class SavedSearchModule {}
