import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { API_PREFIX, DEFAULT_PORT } from './shared/consts/app.consts';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix(API_PREFIX);
  await app.listen(process.env.PORT ?? DEFAULT_PORT);
}
void bootstrap();
