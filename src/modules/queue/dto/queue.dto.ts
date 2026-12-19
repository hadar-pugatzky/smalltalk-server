import { Queue } from '../../../shared/schemas/queue.schema';
import { OwnedDto } from '../../../shared/types/owned-document.types';

/** A queue as the client gets it. */
export type QueueDto = OwnedDto<Queue>;
