import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION, VECTAVOR_CONNECTION, WATSON_CONNECTION } from './shared/consts/connections.consts';
import { AuthModule } from './shared/auth/auth.module';
import { AlertModule } from './modules/alert/alert.module';
import { AlertRuleModule } from './modules/alert-rule/alert-rule.module';
import { ApplicationModule } from './modules/application/application.module';
import { CapsuleModule } from './modules/capsule/capsule.module';
import { ComplexSearchModule } from './modules/complex-search/complex-search.module';
import { ChatroomModule } from './modules/chatroom/chatroom.module';
import { MessageModule } from './modules/message/message.module';
import { QueuesModule } from './modules/queues/queues.module';
import { UserModule } from './modules/user/user.module';
import { AttachmentModule } from './modules/attachment/attachment.module';
import { NicknameModule } from './modules/nickname/nickname.module';
import { PinnedModule } from './modules/pinned/pinned.module';
import { PreferencesModule } from './modules/preferences/preferences.module';
import { WhatsNewModule } from './modules/whats-new/whats-new.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      connectionName: WATSON_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ uri: config.getOrThrow<string>('WATSON_MONGO_URI') }),
    }),
    MongooseModule.forRootAsync({
      connectionName: TAVOR_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ uri: config.getOrThrow<string>('MONGO_URI') }),
    }),
    MongooseModule.forRootAsync({
      connectionName: VECTAVOR_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ uri: config.getOrThrow<string>('VECTAVOR_MONGO_URI') }),
    }),
    AuthModule,
    AlertModule,
    AlertRuleModule,
    ApplicationModule,
    CapsuleModule,
    ChatroomModule,
    ComplexSearchModule,
    MessageModule,
    QueuesModule,
    UserModule,
    WhatsNewModule,
    PreferencesModule,
    PinnedModule,
    NicknameModule,
    AttachmentModule,
  ],
})
export class AppModule {}
