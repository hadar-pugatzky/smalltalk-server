import { Types } from 'mongoose';
import { AuthUser } from '../types/auth.types';

/** The user's allowed applications as ObjectIds; ids that are not valid ObjectIds are ignored. */
export function allowedAppIds(user: AuthUser): Types.ObjectId[] {
  return user.allowedApps.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
}

/**
 * The filter every read-only query starts from: only documents whose application is allowed. `field` is where the
 * collection keeps its application (`application` in messages and chatrooms, `_id` in applications).
 */
export function allowedAppsFilter(user: AuthUser, field: string = 'application'): Record<string, unknown> {
  return { [field]: { $in: allowedAppIds(user) } };
}

export function isAppAllowed(user: AuthUser, applicationId: Types.ObjectId): boolean {
  return user.allowedApps.includes(applicationId.toHexString());
}
