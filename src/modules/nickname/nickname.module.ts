import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Nickname, NICKNAME_SCHEMA } from '../../shared/schemas/nickname.schema';
import { User, USER_SCHEMA } from '../../shared/schemas/user.schema';
import { NicknameController } from './nickname.controller';
import { NicknameService } from './nickname.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: USER_SCHEMA }], WATSON_CONNECTION),
    MongooseModule.forFeature([{ name: Nickname.name, schema: NICKNAME_SCHEMA }], TAVOR_CONNECTION),
  ],
  controllers: [NicknameController],
  providers: [NicknameService],
  exports: [NicknameService],
})
export class NicknameModule {}
