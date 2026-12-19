import { DecodedToken } from '../types/auth.types';
import { JWT_CLAIMS } from '../consts/auth.consts';

const JWT_PART_COUNT = 3;

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function stringClaim(claims: Record<string, unknown>, name: string): string {
  const value = claims[name];
  return typeof value === 'string' ? value : '';
}

/**
 * Reads the token's claims **without verifying its signature**: the gateway verifies every token (and the API key)
 * before the request reaches this server. `email` is required (`null` without it, or when the token is
 * malformed); `allowedApps` is `null` when the token has none, so the guard can answer 422; a missing name claim is `''`, missing `groups` is `[]`.
 */
export function decodeFullVerifiedToken(token: string): DecodedToken | null {
  const parts = token.split('.');
  if (parts.length !== JWT_PART_COUNT) {
    return null;
  }
  try {
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as Record<string, unknown>;
    const email = claims[JWT_CLAIMS.email];
    const allowedApps = claims[JWT_CLAIMS.allowedApps];
    const groups = claims[JWT_CLAIMS.groups];
    if (typeof email !== 'string') {
      return null;
    }
    return {
      username: stringClaim(claims, JWT_CLAIMS.username),
      fullName: stringClaim(claims, JWT_CLAIMS.fullName),
      email,
      groups: isStringArray(groups) ? groups : [],
      firstName: stringClaim(claims, JWT_CLAIMS.firstName),
      lastName: stringClaim(claims, JWT_CLAIMS.lastName),
      displayName: stringClaim(claims, JWT_CLAIMS.displayName),
      uniqueId: stringClaim(claims, JWT_CLAIMS.uniqueId),
      userType: stringClaim(claims, JWT_CLAIMS.userType),
      allowedApps: isStringArray(allowedApps) ? allowedApps : null,
    };
  } catch {
    return null;
  }
}
