import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { decodeFullVerifiedToken } from './utils/jwt-decode.util';
import { AuthenticatedRequest, FullVerifiedToken } from './types/auth.types';
import {
  DEFAULT_DEV_USER_EMAIL,
  DEV_ALL_APPS,
  DEV_USER_FIRST_NAME,
  DEV_USER_LAST_NAME,
  DEV_USER_TYPE,
  PRODUCTION_NODE_ENV,
  INVALID_TOKEN_MESSAGE,
  MISSING_TOKEN_MESSAGE,
  TOKEN_HEADERS,
  UNRESOLVED_SCOPE_MESSAGE,
} from './consts/auth.consts';
import { WATSON_CONNECTION } from '../consts/connections.consts';
import { Application } from '../schemas/application.schema';

/**
 * Puts the decoded token on every request (read with `@GetFullVerifiedTokenWithApiKey()`). The gateway verifies the
 * JWT and the API key; this guard only decodes the token. Outside production a request without a token gets the dev
 * user's token, from `DEV_USER_EMAIL` / `DEV_ALLOWED_APPS`.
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
    const header = TOKEN_HEADERS.map((name) => request.header(name)).find(Boolean);
    if (header) {
      const token = decodeFullVerifiedToken(header);
      if (!token) {
        throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
      }
      if (!token.allowedApps) {
        throw new UnprocessableEntityException(UNRESOLVED_SCOPE_MESSAGE);
      }
      request.token = { ...token, allowedApps: token.allowedApps };
      return true;
    }
    if (this._config.get<string>('NODE_ENV') === PRODUCTION_NODE_ENV) {
      throw new UnauthorizedException(MISSING_TOKEN_MESSAGE);
    }
    request.token = await this._devToken();
    return true;
  }

  private async _devToken(): Promise<FullVerifiedToken> {
    const email = this._config.get<string>('DEV_USER_EMAIL') ?? DEFAULT_DEV_USER_EMAIL;
    const username = email.split('@')[0];
    const fullName = `${DEV_USER_FIRST_NAME} ${DEV_USER_LAST_NAME}`;
    return {
      username,
      fullName,
      email,
      groups: [],
      firstName: DEV_USER_FIRST_NAME,
      lastName: DEV_USER_LAST_NAME,
      displayName: fullName,
      uniqueId: username,
      userType: DEV_USER_TYPE,
      allowedApps: await this._devAllowedApps(),
    };
  }

  private async _devAllowedApps(): Promise<string[]> {
    const setting = this._config.get<string>('DEV_ALLOWED_APPS') ?? DEV_ALL_APPS;
    if (setting.trim() === DEV_ALL_APPS) {
      const applications = await this._applications.find({}, { _id: 1 }).lean<Application[]>().exec();
      return applications.map((application) => application._id.toHexString());
    }
    return setting
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
  }
}
