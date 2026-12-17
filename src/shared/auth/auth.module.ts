import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { WATSON_CONNECTION } from '../consts/connections.consts';
import { Application, APPLICATION_SCHEMA } from '../schemas/application.schema';

/** Runs `AuthGuard` on every route; `GET /auth/me` returns the signed-in user. */
@Module({
  imports: [MongooseModule.forFeature([{ name: Application.name, schema: APPLICATION_SCHEMA }], WATSON_CONNECTION)],
  controllers: [AuthController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}
