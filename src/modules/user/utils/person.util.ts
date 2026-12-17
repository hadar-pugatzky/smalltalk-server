import { Types } from 'mongoose';
import { FullVerifiedToken } from '../../../shared/auth/types/auth.types';
import { allowedAppIds } from '../../../shared/auth/utils/allowed-apps.util';
import { avatarColor, avatarLetter, personDisplayName } from '../../../shared/utils/display-labels.util';
import { Person } from '../types/user.types';

export function toPerson(id: string, name: string, originalId: string, phone: string): Person {
  return {
    id,
    name: personDisplayName(name, originalId),
    baseName: name,
    original_id: originalId,
    phone,
    letter: avatarLetter(name),
    color: avatarColor(id),
  };
}

/**
 * The applications a list may cover: the allowed ones, narrowed (never widened) by `appIds`. Filter on `field`
 * (`application` in chatrooms and messages).
 */
export function appScopeFilter(
  appIds: string[] | undefined,
  token: FullVerifiedToken,
  field: string = 'application',
): Record<string, unknown> {
  const allowed = allowedAppIds(token);
  const scope = appIds?.length ? allowed.filter((appId) => appIds.includes(appId.toHexString())) : allowed;
  return { [field]: { $in: scope } };
}

/** Valid ObjectIds among `ids`, each once. */
export function uniqueObjectIds(ids: string[]): Types.ObjectId[] {
  return [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
}
