import { Schema } from 'mongoose';
import { CollectionName } from '../consts/collections.consts';

/**
 * Schema for a collection whose documents are stored as the client sends/receives them: only the unique key and the
 * seed position are declared; every other field passes through (`strict: false`).
 */
export function createPassThroughSchema(collection: CollectionName, uniqueKey: string = 'id'): Schema {
  return new Schema(
    { [uniqueKey]: { type: String, required: true, unique: true }, order: { type: Number, index: true } },
    { collection, strict: false, versionKey: false },
  );
}
