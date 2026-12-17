import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from './current-user.decorator';
import type { AuthUser } from './types/auth.types';

/** The signed-in user: who they are and which applications they may see. */
@Controller('auth')
export class AuthController {
  /** `{ email, allowedApps }` from the request's JWT (or the dev user outside production). */
  @Get('me')
  public me(@CurrentUser() user: AuthUser): AuthUser {
    return { email: user.email, allowedApps: user.allowedApps };
  }
}
