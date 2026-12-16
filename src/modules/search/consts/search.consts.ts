import { SearchType } from '../types/search.types';

export const SEARCH_TYPES: SearchType[] = ['complexSearch', 'generalSearch', 'combinedSearchQuery', 'chatSearch'];

export const SEARCH_DEFAULT_LIMIT = 50;
export const SEARCH_MAX_LIMIT = 500;

/** How the client marks a capsule inside a content condition's words (`#cap:<originId>`). */
export const CAPSULE_TOKEN_PREFIX = '#cap:';

/** Fields read from a matching message. */
export const SEARCH_HIT_PROJECTION = { _id: 1, 'to.chat_room_id': 1, sent_datetime: 1 };
