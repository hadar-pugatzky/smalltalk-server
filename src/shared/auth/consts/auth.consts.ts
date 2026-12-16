/** Names of the JWT claims the server reads. Change here if the real token names them differently. */
export const JWT_CLAIMS = {
  email: 'email',
  allowedApps: 'allowedApps',
} as const;

export const BEARER_PREFIX = 'Bearer ';

/** `DEV_ALLOWED_APPS=all` gives the local dev user every application in the read-only database. */
export const DEV_ALL_APPS = 'all';

export const DEFAULT_DEV_USER_EMAIL = 'dev@localhost';

/** With `NODE_ENV=production` a request without a token is refused (no dev user). */
export const PRODUCTION_NODE_ENV = 'production';

export const MISSING_TOKEN_MESSAGE = 'Missing bearer token';
export const INVALID_TOKEN_MESSAGE = 'Invalid token';
