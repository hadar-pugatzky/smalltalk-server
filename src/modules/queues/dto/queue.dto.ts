import { ApplicationDto } from '../../application/dto/application.dto';
import { ComplexCondition } from '../../complex-search/types/complex-search.types';

/** A saved search as the API returns it; `id` is an alias of `_id`, `application` an id. */
export type QueueDto = {
  _id: string;
  id: string;
  name: string;
  query: ComplexCondition;
  application: string;
  admins: string[];
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/** As `GET /queues` lists it: with the whole application, `null` when it no longer exists. */
export type ListedQueueDto = Omit<QueueDto, 'application'> & { application: ApplicationDto | null };
