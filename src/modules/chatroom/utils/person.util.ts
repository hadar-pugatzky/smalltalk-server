import { Types } from 'mongoose';
import { Person } from '../../../shared/types/client-shapes.types';
import { avatarColor, avatarLetter, personDisplayName } from '../../../shared/utils/display-labels.util';

export function toPerson(id: string, name: string, originalId: string): Person {
  return {
    id,
    name: personDisplayName(name, originalId),
    baseName: name,
    original_id: originalId,
    letter: avatarLetter(name),
    color: avatarColor(id),
  };
}

/** Valid ObjectIds among `ids`, each once. */
export function uniqueObjectIds(ids: string[]): Types.ObjectId[] {
  return [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
}
