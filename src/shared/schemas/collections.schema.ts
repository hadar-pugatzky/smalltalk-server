import { Schema } from 'mongoose';
import { COLLECTIONS, CollectionName } from '../consts/collections.consts';
import { createPassThroughSchema } from './pass-through.schema';

/** The schema of every collection; `settings` is keyed by `key`, the rest by `id`. */
export const COLLECTION_SCHEMAS: Record<CollectionName, Schema> = {
  apps: createPassThroughSchema(COLLECTIONS.apps),
  people: createPassThroughSchema(COLLECTIONS.people),
  chats: createPassThroughSchema(COLLECTIONS.chats),
  attachments: createPassThroughSchema(COLLECTIONS.attachments),
  subjects: createPassThroughSchema(COLLECTIONS.subjects),
  notifications: createPassThroughSchema(COLLECTIONS.notifications),
  translators: createPassThroughSchema(COLLECTIONS.translators),
  zones: createPassThroughSchema(COLLECTIONS.zones),
  capsules: createPassThroughSchema(COLLECTIONS.capsules),
  settings: createPassThroughSchema(COLLECTIONS.settings, 'key'),
};

/** `MongooseModule.forFeature` entries for the given collections. */
export function modelDefinitions(collections: CollectionName[]): { name: string; schema: Schema }[] {
  return collections.map((collection) => ({ name: collection, schema: COLLECTION_SCHEMAS[collection] }));
}
