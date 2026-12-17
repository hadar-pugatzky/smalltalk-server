import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { AuthenticatedRequest, FullVerifiedToken } from './types/auth.types';

/**
 * The request's verified token, decoded by `AuthGuard`: who the user is and which applications they may see. The
 * gateway verifies the JWT and the API key before the request reaches this server.
 */
export const GetFullVerifiedTokenWithApiKey = createParamDecorator(
  (_data: unknown, context: ExecutionContext): FullVerifiedToken =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().token,
);
