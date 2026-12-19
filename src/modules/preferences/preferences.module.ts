import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Preferences, PREFERENCES_SCHEMA } from '../../shared/schemas/preferences.schema';
import { PreferencesController } from './preferences.controller';
import { PreferencesService } from './preferences.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Preferences.name, schema: PREFERENCES_SCHEMA }], TAVOR_CONNECTION)],
  controllers: [PreferencesController],
  providers: [PreferencesService],
})
export class PreferencesModule {}
