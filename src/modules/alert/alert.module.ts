import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Alert, ALERT_SCHEMA } from '../../shared/schemas/alert.schema';
import { AlertController } from './alert.controller';
import { AlertService } from './alert.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Alert.name, schema: ALERT_SCHEMA }], TAVOR_CONNECTION)],
  controllers: [AlertController],
  providers: [AlertService],
})
export class AlertModule {}
