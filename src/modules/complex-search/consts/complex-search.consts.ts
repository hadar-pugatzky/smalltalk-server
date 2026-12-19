/** How deep a query may nest. */
export const MAX_QUERY_DEPTH = 20;

/** How long a finished background search can still be streamed. */
export const FINISHED_SEARCH_LIFETIME_MILLISECONDS = 5 * 60_000;

export const EVENT_STREAM_CONTENT_TYPE = 'text/event-stream';
export const SEARCH_ID_HEADER = 'X-Search-Id';

export const BIG_SEARCH_NOT_FOUND = 'Search not found';
export const BIG_SEARCH_FAILED = 'Search failed';
