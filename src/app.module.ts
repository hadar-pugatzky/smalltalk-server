import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from './shared/consts/connections.consts';
import { AuthModule } from './shared/auth/auth.module';
import { CorpusModule } from './modules/corpus/corpus.module';
import { MessageModule } from './modules/message/message.module';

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
    AuthModule,
    CorpusModule,
    MessageModule,
  ],
})
export class AppModule {}
