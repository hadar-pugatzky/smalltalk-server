import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Alert } from '../../shared/schemas/alert.schema';
import { StoredDocument } from '../../shared/types/owned-document.types';
import { createOwn, removeOwn, toOwnedDto, updateOwn } from '../../shared/utils/owned-document.util';
import { AlertDto } from './types/alert.types';

/** The user's alerts, in our `smalltalk` database. Owner only. */
@Injectable()
export class AlertService {
  public constructor(@InjectModel(Alert.name, TAVOR_CONNECTION) private readonly _alertModel: Model<Alert>) {}

  /** Newest first. */
  public async list(user: AuthUser): Promise<AlertDto[]> {
    const documents = await this._alertModel
      .find({ ownerEmail: user.email })
      .sort({ _id: -1 })
      .lean<StoredDocument<Alert>[]>()
      .exec();
    return documents.map((document) => toOwnedDto(document, user));
  }

  public async create(user: AuthUser, fields: Partial<Alert>): Promise<AlertDto> {
    return createOwn(this._alertModel, user, fields);
  }

  public async update(user: AuthUser, id: string, fields: Partial<Alert>): Promise<AlertDto> {
    return updateOwn(this._alertModel, user, id, fields);
  }

  public async remove(user: AuthUser, id: string): Promise<void> {
    return removeOwn(this._alertModel, user, id);
  }
}
