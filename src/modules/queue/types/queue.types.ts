/** Who marked an item seen (`'me'` for the signed-in user) and when. */
export type SeenRecord = { by: string; at: string };

/** Seen records by queue item id. */
export type QueueSeenMap = Record<string, SeenRecord>;
