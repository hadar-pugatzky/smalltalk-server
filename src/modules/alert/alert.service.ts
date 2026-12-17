import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Alert } from '../../shared/schemas/alert.schema';
import { StoredDocument } from '../../shared/types/owned-document.types';
import { createOwn, removeOwn, toOwnedDto, updateOwn } from '../../shared/utils/owned-document.util';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';
import { AlertDto } from './types/alert.types';

/** The user's alerts, in our `smalltalk` database. Owner only. */
@Injectable()
export class AlertService {
  public constructor(@InjectModel(Alert.name, TAVOR_CONNECTION) private readonly _alertModel: Model<Alert>) {}

  /** Newest first. */
  public async getAll(token: FullVerifiedToken): Promise<AlertDto[]> {
    const documents = await this._alertModel
      .find({ ownerEmail: token.email })
      .sort({ _id: -1 })
      .lean<StoredDocument<Alert>[]>()
      .exec();
    return documents.map((document) => toOwnedDto(document, token));
  }

  public async create(fields: CreateAlertDto, token: FullVerifiedToken): Promise<AlertDto> {
    return createOwn(this._alertModel, fields, token);
  }

  public async update(id: string, fields: UpdateAlertDto, token: FullVerifiedToken): Promise<AlertDto> {
    return updateOwn(this._alertModel, id, fields, token);
  }

  public async remove(id: string, token: FullVerifiedToken): Promise<void> {
    return removeOwn(this._alertModel, id, token);
  }
}
