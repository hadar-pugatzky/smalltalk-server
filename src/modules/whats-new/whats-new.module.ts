import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { VersionSeen, VERSION_SEEN_SCHEMA } from '../../shared/schemas/version-seen.schema';
import { WhatsNewController } from './whats-new.controller';
import { WhatsNewService } from './whats-new.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: VersionSeen.name, schema: VERSION_SEEN_SCHEMA }], TAVOR_CONNECTION)],
  controllers: [WhatsNewController],
  providers: [WhatsNewService],
})
export class WhatsNewModule {}
