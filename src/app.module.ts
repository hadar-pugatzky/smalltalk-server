import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { DEFAULT_MONGO_URI } from './shared/consts/app.consts';
import { CorpusModule } from './modules/corpus/corpus.module';
import { CapsulesModule } from './modules/capsules/capsules.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ uri: config.get<string>('MONGO_URI') ?? DEFAULT_MONGO_URI }),
    }),
    CorpusModule,
    CapsulesModule,
  ],
})
export class AppModule {}
