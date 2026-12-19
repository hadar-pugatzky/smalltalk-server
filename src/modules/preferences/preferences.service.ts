import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Preferences } from '../../shared/schemas/preferences.schema';
import { definedFields } from '../../shared/utils/owned-document.util';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';

/** Each user's settings. */
@Injectable()
export class PreferencesService {
  public constructor(
    @InjectModel(Preferences.name, TAVOR_CONNECTION) private readonly _preferencesModel: Model<Preferences>,
  ) {}

  /** The user's settings, created with the defaults on first read. */
  public async get(token: FullVerifiedToken): Promise<Preferences> {
    return this._save({}, token);
  }

  public async update(changes: UpdatePreferencesDto, token: FullVerifiedToken): Promise<Preferences> {
    return this._save(definedFields(changes), token);
  }

  private async _save(changes: Partial<Preferences>, token: FullVerifiedToken): Promise<Preferences> {
    const saved = await this._preferencesModel
      .findOneAndUpdate(
        { username: token.username },
        { $set: changes },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, projection: { _id: 0 } },
      )
      .lean<Preferences>()
      .exec();
    return saved as Preferences;
  }
}
