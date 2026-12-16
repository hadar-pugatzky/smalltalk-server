import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { decodeJwtUser } from './utils/jwt-decode.util';
import { AuthUser, AuthenticatedRequest } from './types/auth.types';
import {
  BEARER_PREFIX,
  DEFAULT_DEV_USER_EMAIL,
  DEV_ALL_APPS,
  PRODUCTION_NODE_ENV,
  INVALID_TOKEN_MESSAGE,
  MISSING_TOKEN_MESSAGE,
} from './consts/auth.consts';
import { WATSON_CONNECTION } from '../consts/connections.consts';
import { Application } from '../schemas/application.schema';

/**
 * Puts the signed-in user on every request. The gateway verifies the JWT; this guard only decodes it.
 * Outside production a request without a token gets the dev user from `DEV_USER_EMAIL` / `DEV_ALLOWED_APPS`.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  public constructor(
    private readonly _config: ConfigService,
    @InjectModel(Application.name, WATSON_CONNECTION)
    private readonly _applications: Model<Application>,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    if (header?.startsWith(BEARER_PREFIX)) {
      const user = decodeJwtUser(header.slice(BEARER_PREFIX.length));
      if (!user) {
        throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
      }
      request.user = user;
      return true;
    }
    if (this._config.get<string>('NODE_ENV') === PRODUCTION_NODE_ENV) {
      throw new UnauthorizedException(MISSING_TOKEN_MESSAGE);
    }
    request.user = await this._devUser();
    return true;
  }

  private async _devUser(): Promise<AuthUser> {
    const email = this._config.get<string>('DEV_USER_EMAIL') ?? DEFAULT_DEV_USER_EMAIL;
    const setting = this._config.get<string>('DEV_ALLOWED_APPS') ?? DEV_ALL_APPS;
    if (setting.trim() === DEV_ALL_APPS) {
      const applications = await this._applications.find({}, { _id: 1 }).lean<Application[]>().exec();
      return { email, allowedApps: applications.map((application) => application._id.toHexString()) };
    }
    return {
      email,
      allowedApps: setting
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    };
  }
}
