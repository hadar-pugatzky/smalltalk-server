import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { User, USER_SCHEMA } from '../../shared/schemas/user.schema';
import { NicknameModule } from '../nickname/nickname.module';
import { PinnedModule } from '../pinned/pinned.module';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: USER_SCHEMA }], WATSON_CONNECTION),
    NicknameModule,
    PinnedModule,
  ],
  controllers: [UserController],
  providers: [UserService],
})
export class UserModule {}
