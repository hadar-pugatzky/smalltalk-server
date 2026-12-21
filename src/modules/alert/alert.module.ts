import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Alert, ALERT_SCHEMA } from '../../shared/schemas/alert.schema';
import { ALERT_NOTIFICATION_SCHEMA, AlertNotification } from '../../shared/schemas/alert-notification.schema';
import { AlertController } from './alert.controller';
import { AlertService } from './alert.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Alert.name, schema: ALERT_SCHEMA },
        { name: AlertNotification.name, schema: ALERT_NOTIFICATION_SCHEMA },
      ],
      TAVOR_CONNECTION,
    ),
  ],
  controllers: [AlertController],
  providers: [AlertService],
})
export class AlertModule {}
