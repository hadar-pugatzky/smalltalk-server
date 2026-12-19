export type NeighborDirection = 'before' | 'after';

/** `GET message/has-more`: messages outside the window on each side. */
export type HasMore = { before: number; after: number };

/** `POST message/update-reads`: how many messages are marked read, and how many of them were not before. */
export type UpdateReadsResult = { success: true; insertedCount: number; upsertedCount: number };

export type ReadEntry = { appUserEmail: string; displayName: string; readDatetime: Date };

/** Read entries by message id; an id without any maps to `[]`. */
export type ReadsByMessage = Record<string, ReadEntry[]>;
