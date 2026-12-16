/** MongoDB collection names (also used as Mongoose model names). */
export const COLLECTIONS = {
  apps: 'apps',
  people: 'people',
  chats: 'chats',
  attachments: 'attachments',
  subjects: 'subjects',
  notifications: 'notifications',
  translators: 'translators',
  zones: 'zones',
  capsules: 'capsules',
  settings: 'settings',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

/** Key of the single `settings` document that holds the corpus' date range and "today". */
export const CORPUS_SETTINGS_KEY = 'corpus';
