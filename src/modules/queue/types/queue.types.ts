import { Queue } from '../../../shared/schemas/queue.schema';
import { OwnedDto } from '../../../shared/types/owned-document.types';

/** A queue as the client gets it. */
export type QueueDto = OwnedDto<Queue>;

/** Who marked an item seen (`'me'` for the signed-in user) and when. */
export type SeenRecord = { by: string; at: string };

/** Seen records by queue item id. */
export type QueueSeenMap = Record<string, SeenRecord>;

export type MarkSeenRequest = { itemIds: string[]; at: string };
