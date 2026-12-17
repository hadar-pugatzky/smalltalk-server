import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Alert } from '../../shared/schemas/alert.schema';
import { Queue } from '../../shared/schemas/queue.schema';
import { SavedSearch } from '../../shared/schemas/saved-search.schema';
import { StoredDocument } from '../../shared/types/owned-document.types';
import { createOwn, removeOwn, toOwnedDto, updateOwn, visibleFilter } from '../../shared/utils/owned-document.util';
import { CreateSavedSearchDto } from './dto/create-saved-search.dto';
import { UpdateSavedSearchDto } from './dto/update-saved-search.dto';
import { SavedSearchDto } from './types/saved-search.types';

/** Saved searches in our `smalltalk` database: the user's own plus the team's shared ones. */
@Injectable()
export class SavedSearchService {
  public constructor(
    @InjectModel(SavedSearch.name, TAVOR_CONNECTION) private readonly _savedSearchModel: Model<SavedSearch>,
    @InjectModel(Alert.name, TAVOR_CONNECTION) private readonly _alertModel: Model<Alert>,
    @InjectModel(Queue.name, TAVOR_CONNECTION) private readonly _queueModel: Model<Queue>,
  ) {}

  /** The user's searches first (newest first), then the shared ones. */
  public async getAll(token: FullVerifiedToken): Promise<SavedSearchDto[]> {
    const documents = await this._savedSearchModel
      .find(visibleFilter(token))
      .sort({ _id: -1 })
      .lean<StoredDocument<SavedSearch>[]>()
      .exec();
    const searches = documents.map((document) => toOwnedDto(document, token));
    return [...searches.filter((search) => search.mine), ...searches.filter((search) => !search.mine)];
  }

  public async create(fields: CreateSavedSearchDto, token: FullVerifiedToken): Promise<SavedSearchDto> {
    return createOwn(this._savedSearchModel, { ...fields, shared: false }, token);
  }

  public async update(id: string, fields: UpdateSavedSearchDto, token: FullVerifiedToken): Promise<SavedSearchDto> {
    return updateOwn(this._savedSearchModel, id, fields, token);
  }

  /** Deletes the search and the user's alerts and queues on it. */
  public async remove(id: string, token: FullVerifiedToken): Promise<void> {
    await removeOwn(this._savedSearchModel, id, token);
    await Promise.all([
      this._alertModel.deleteMany({ ownerEmail: token.email, searchId: id }).exec(),
      this._queueModel.deleteMany({ ownerEmail: token.email, searchId: id }).exec(),
    ]);
  }
}
