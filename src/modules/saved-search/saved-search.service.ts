import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Alert } from '../../shared/schemas/alert.schema';
import { Queue } from '../../shared/schemas/queue.schema';
import { SavedSearch } from '../../shared/schemas/saved-search.schema';
import { StoredDocument } from '../../shared/types/owned-document.types';
import { createOwn, removeOwn, toOwnedDto, updateOwn, visibleFilter } from '../../shared/utils/owned-document.util';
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
  public async list(user: AuthUser): Promise<SavedSearchDto[]> {
    const documents = await this._savedSearchModel
      .find(visibleFilter(user))
      .sort({ _id: -1 })
      .lean<StoredDocument<SavedSearch>[]>()
      .exec();
    const searches = documents.map((document) => toOwnedDto(document, user));
    return [...searches.filter((search) => search.mine), ...searches.filter((search) => !search.mine)];
  }

  public async create(user: AuthUser, fields: Partial<SavedSearch>): Promise<SavedSearchDto> {
    return createOwn(this._savedSearchModel, user, { ...fields, shared: false });
  }

  public async update(user: AuthUser, id: string, fields: Partial<SavedSearch>): Promise<SavedSearchDto> {
    return updateOwn(this._savedSearchModel, user, id, fields);
  }

  /** Deletes the search and the user's alerts and queues on it. */
  public async remove(user: AuthUser, id: string): Promise<void> {
    await removeOwn(this._savedSearchModel, user, id);
    await Promise.all([
      this._alertModel.deleteMany({ ownerEmail: user.email, searchId: id }).exec(),
      this._queueModel.deleteMany({ ownerEmail: user.email, searchId: id }).exec(),
    ]);
  }
}
