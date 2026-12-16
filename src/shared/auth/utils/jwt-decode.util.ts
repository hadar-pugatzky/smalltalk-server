import { AuthUser } from '../types/auth.types';
import { JWT_CLAIMS } from '../consts/auth.consts';

const JWT_PART_COUNT = 3;

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/**
 * Reads the user out of a JWT **without verifying its signature**: the gateway verifies every token before the
 * request reaches this server. `null` when the token is malformed or lacks the claims.
 */
export function decodeJwtUser(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== JWT_PART_COUNT) {
    return null;
  }
  try {
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as Record<string, unknown>;
    const email = claims[JWT_CLAIMS.email];
    const allowedApps = claims[JWT_CLAIMS.allowedApps];
    if (typeof email !== 'string' || !isStringArray(allowedApps)) {
      return null;
    }
    return { email, allowedApps };
  } catch {
    return null;
  }
}
