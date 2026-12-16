import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CorpusController } from './corpus.controller';
import { CorpusService } from './corpus.service';
import { CORPUS_COLLECTIONS } from './consts/corpus.consts';
import { AttachmentsModule } from '../attachments/attachments.module';
import { collectionRepositoryProvider } from '../../shared/repositories/collection.repository';
import { modelDefinitions } from '../../shared/schemas/collections.schema';

@Module({
  imports: [MongooseModule.forFeature(modelDefinitions([...CORPUS_COLLECTIONS])), AttachmentsModule],
  controllers: [CorpusController],
  providers: [...CORPUS_COLLECTIONS.map(collectionRepositoryProvider), CorpusService],
})
export class CorpusModule {}
