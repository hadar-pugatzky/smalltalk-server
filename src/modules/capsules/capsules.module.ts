import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CapsulesController } from './capsules.controller';
import { CapsulesService } from './capsules.service';
import { COLLECTIONS } from '../../shared/consts/collections.consts';
import { collectionRepositoryProvider } from '../../shared/repositories/collection.repository';
import { modelDefinitions } from '../../shared/schemas/collections.schema';

@Module({
  imports: [MongooseModule.forFeature(modelDefinitions([COLLECTIONS.capsules]))],
  controllers: [CapsulesController],
  providers: [collectionRepositoryProvider(COLLECTIONS.capsules), CapsulesService],
})
export class CapsulesModule {}
