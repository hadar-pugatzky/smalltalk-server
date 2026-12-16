import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { COLLECTIONS } from '../../shared/consts/collections.consts';
import { collectionRepositoryProvider } from '../../shared/repositories/collection.repository';
import { modelDefinitions } from '../../shared/schemas/collections.schema';

/** The `attachments` collection: one document per media item. */
@Module({
  imports: [MongooseModule.forFeature(modelDefinitions([COLLECTIONS.attachments]))],
  providers: [collectionRepositoryProvider(COLLECTIONS.attachments)],
  exports: [collectionRepositoryProvider(COLLECTIONS.attachments)],
})
export class AttachmentsModule {}
