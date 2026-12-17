import { SavedSearch } from '../../../shared/schemas/saved-search.schema';
import { BodyFields } from '../../../shared/types/owned-document.types';

/** What a client may write on a saved search. `owner` and `shared` (team searches) are not writable. */
export const SAVED_SEARCH_FIELDS: BodyFields<SavedSearch> = {
  name: 'string',
  appId: 'string',
  contacts: 'stringArray',
  rooms: 'stringArray',
  note: 'string',
  created: 'string',
  lastRun: 'string',
  hits: 'number',
  pinned: 'boolean',
  queue: 'object',
  tree: 'object',
  subscriberCount: 'number',
};

export const SAVED_SEARCH_REQUIRED: (keyof SavedSearch)[] = ['name', 'tree'];
