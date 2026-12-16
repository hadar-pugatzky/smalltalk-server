import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { VECTAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Capsule, CAPSULE_SCHEMA } from '../../shared/schemas/capsule.schema';
import { CapsuleController } from './capsule.controller';
import { CapsuleService } from './capsule.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Capsule.name, schema: CAPSULE_SCHEMA }], VECTAVOR_CONNECTION)],
  controllers: [CapsuleController],
  providers: [CapsuleService],
})
export class CapsuleModule {}
