import { Provider } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from './base.repository';
import { CollectionName } from '../consts/collections.consts';

/** Repository for one pass-through collection. */
export class CollectionRepository<T> extends BaseRepository<T> {
  public constructor(model: Model<T>) {
    super(model);
  }
}

/** Injection token of the repository for `collection` (use with `@Inject`). */
export function repositoryToken(collection: CollectionName): string {
  return `${collection}Repository`;
}

/** Nest provider that builds the repository for `collection` from its Mongoose model. */
export function collectionRepositoryProvider(collection: CollectionName): Provider {
  return {
    provide: repositoryToken(collection),
    useFactory: (model: Model<unknown>) => new CollectionRepository(model),
    inject: [getModelToken(collection)],
  };
}
