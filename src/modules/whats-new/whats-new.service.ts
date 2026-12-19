import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { VersionSeen } from '../../shared/schemas/version-seen.schema';
import { CURRENT_VERSION } from './consts/whats-new.consts';
import { WhatsNew } from './types/whats-new.types';

/** The app's version, and whether the user has seen its news. */
@Injectable()
export class WhatsNewService {
  public constructor(
    @InjectModel(VersionSeen.name, TAVOR_CONNECTION) private readonly _versionSeenModel: Model<VersionSeen>,
  ) {}

  public async get(token: FullVerifiedToken): Promise<WhatsNew> {
    const seen = await this._versionSeenModel.findOne({ username: token.username }).lean<VersionSeen>().exec();
    return { currentVersion: CURRENT_VERSION, hasNewContent: seen?.version !== CURRENT_VERSION };
  }

  public async acknowledge(token: FullVerifiedToken): Promise<true> {
    await this._versionSeenModel
      .updateOne({ username: token.username }, { $set: { version: CURRENT_VERSION } }, { upsert: true })
      .exec();
    return true;
  }
}
