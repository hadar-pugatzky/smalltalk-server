import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application, APPLICATION_SCHEMA } from '../../shared/schemas/application.schema';
import { Pin, PIN_SCHEMA } from '../../shared/schemas/pin.schema';
import { User, USER_SCHEMA } from '../../shared/schemas/user.schema';
import { PinnedController } from './pinned.controller';
import { PinnedService } from './pinned.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Application.name, schema: APPLICATION_SCHEMA },
        { name: User.name, schema: USER_SCHEMA },
      ],
      WATSON_CONNECTION,
    ),
    MongooseModule.forFeature([{ name: Pin.name, schema: PIN_SCHEMA }], TAVOR_CONNECTION),
  ],
  controllers: [PinnedController],
  providers: [PinnedService],
  exports: [PinnedService],
})
export class PinnedModule {}
