import { Controller, Get } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from './full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken, Identity } from './types/auth.types';

/** The signed-in user. The applications they may see are `GET application`. */
@Controller('auth')
export class AuthController {
  /** Who the request's token belongs to (the dev user outside production). */
  @Get('me')
  public me(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Identity {
    const { email, username, userType } = token;
    return { email, username, userType };
  }
}
