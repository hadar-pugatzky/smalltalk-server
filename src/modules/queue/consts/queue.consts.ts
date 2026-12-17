import { Queue } from '../../../shared/schemas/queue.schema';
import { BodyFields } from '../../../shared/types/owned-document.types';

/** What a client may write on a queue. `owner` and `shared` (team queues) are not writable. */
export const QUEUE_FIELDS: BodyFields<Queue> = {
  searchId: 'string',
  name: 'string',
  color: 'string',
  active: 'boolean',
  words: 'stringArray',
  max: 'number',
};

export const QUEUE_REQUIRED: (keyof Queue)[] = ['searchId', 'name'];

/** `by` of the signed-in user's own seen records, as the client shows them. */
export const SEEN_BY_ME = 'me';
