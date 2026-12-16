import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { CORPUS_COLLECTIONS, CORPUS_NOT_SEEDED_MESSAGE } from './consts/corpus.consts';
import { CorpusDto, JsonRecord } from './types/corpus.types';
import { assembleCorpus, CorpusCollections } from './utils/corpus-assemble.util';
import { COLLECTIONS, CollectionName } from '../../shared/consts/collections.consts';
import { CollectionRepository, repositoryToken } from '../../shared/repositories/collection.repository';

/** Builds the `/api/bootstrap` payload. The corpus is read-only, so it is cached after the first build. */
@Injectable()
export class CorpusService {
  private _cached: CorpusDto | null = null;

  public constructor(private readonly _moduleRef: ModuleRef) {}

  public async getCorpus(): Promise<CorpusDto> {
    if (this._cached) {
      return this._cached;
    }
    const collections = [...CORPUS_COLLECTIONS, COLLECTIONS.attachments];
    const entries = await Promise.all(
      collections.map(async (collection): Promise<[CollectionName, JsonRecord[]]> => [
        collection,
        await this._repository(collection).findAll(),
      ]),
    );
    const corpus = assembleCorpus(Object.fromEntries(entries) as CorpusCollections);
    if (!corpus) {
      throw new ServiceUnavailableException(CORPUS_NOT_SEEDED_MESSAGE);
    }
    this._cached = corpus;
    return corpus;
  }

  private _repository(collection: CollectionName): CollectionRepository<JsonRecord> {
    return this._moduleRef.get<CollectionRepository<JsonRecord>>(repositoryToken(collection), { strict: false });
  }
}
