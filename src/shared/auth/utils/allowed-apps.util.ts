import { Types } from 'mongoose';
import { FullVerifiedToken } from '../types/auth.types';

/** The token's allowed applications as ObjectIds; ids that are not valid ObjectIds are ignored. */
export function allowedAppIds(token: FullVerifiedToken): Types.ObjectId[] {
  return token.allowedApps.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
}

/**
 * The filter every read-only query starts from: only documents whose application is allowed. `field` is where the
 * collection keeps its application (`application` in messages and chatrooms, `_id` in applications).
 */
export function allowedAppsFilter(token: FullVerifiedToken, field: string = 'application'): Record<string, unknown> {
  return { [field]: { $in: allowedAppIds(token) } };
}

export function isAppAllowed(token: FullVerifiedToken, applicationId: Types.ObjectId): boolean {
  return token.allowedApps.includes(applicationId.toHexString());
}
