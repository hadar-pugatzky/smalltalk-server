import { COLLECTIONS } from '../../../shared/consts/collections.consts';

/** Collections owned by the corpus module (attachments come from AttachmentsModule). */
export const CORPUS_COLLECTIONS = [
  COLLECTIONS.apps,
  COLLECTIONS.people,
  COLLECTIONS.chats,
  COLLECTIONS.subjects,
  COLLECTIONS.notifications,
  COLLECTIONS.translators,
  COLLECTIONS.zones,
  COLLECTIONS.settings,
] as const;

export const CORPUS_NOT_SEEDED_MESSAGE = 'Corpus not seeded — run npm run seed';
