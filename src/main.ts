import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NullBodyInterceptor } from './shared/interceptors/null-body.interceptor';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api/v1');
  /* DTO classes are validated with class-validator; `transform` turns query strings into the DTO's types, `whitelist` drops undeclared fields */
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalInterceptors(new NullBodyInterceptor());
  await app.listen(config.getOrThrow<string>('PORT'));
}
void bootstrap();
