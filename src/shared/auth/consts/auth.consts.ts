import { FullVerifiedToken } from '../types/auth.types';

/** Names of the JWT claims the server reads. Change here if the real token names them differently. */
export const JWT_CLAIMS: Record<keyof FullVerifiedToken, string> = {
  username: 'username',
  fullName: 'fullName',
  email: 'email',
  groups: 'groups',
  firstName: 'firstName',
  lastName: 'lastName',
  displayName: 'displayName',
  uniqueId: 'uniqueId',
  userType: 'userType',
  allowedApps: 'allowedApps',
};

/** The headers that may carry the session token, first match wins. */
export const TOKEN_HEADERS = ['token', 'rsa-token'];

/** `DEV_ALLOWED_APPS=all` gives the local dev user every application in the read-only database. */
export const DEV_ALL_APPS = 'all';

export const DEFAULT_DEV_USER_EMAIL = 'dev@localhost';
export const DEV_USER_FIRST_NAME = 'Dev';
export const DEV_USER_LAST_NAME = 'User';
export const DEV_USER_TYPE = 'user';

/** With `NODE_ENV=production` a request without a token is refused (no dev user). */
export const PRODUCTION_NODE_ENV = 'production';

export const MISSING_TOKEN_MESSAGE = 'Missing token';
export const INVALID_TOKEN_MESSAGE = 'Invalid token';
export const UNRESOLVED_SCOPE_MESSAGE = 'The token has no allowedApps';
