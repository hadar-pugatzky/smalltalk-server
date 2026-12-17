import { Controller, Get } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from './full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from './types/auth.types';

/** The signed-in user: who they are and which applications they may see. */
@Controller('auth')
export class AuthController {
  /** The request's decoded token (or the dev user's outside production). */
  @Get('me')
  public me(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): FullVerifiedToken {
    return token;
  }
}
