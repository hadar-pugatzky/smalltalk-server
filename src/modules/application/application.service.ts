import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter, isAppAllowed } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application } from '../../shared/schemas/application.schema';
import { Message } from '../../shared/schemas/message.schema';
import { contentFilter, escapeRegex } from '../search/utils/search-filter.util';
import { APPLICATION_SEARCH_DEFAULT_LIMIT } from './consts/application.consts';
import { ApplicationSearchCount } from './types/application.types';

/** Applications and phrase search inside one of them, read from Watson. Nothing is cached. */
@Injectable()
export class ApplicationService {
  public constructor(
    @InjectModel(Application.name, WATSON_CONNECTION) private readonly _applicationModel: Model<Application>,
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
  ) {}

  /** The user's permitted applications whose name contains `search`, by name; every one when `limit` is absent. */
  public async getAll(
    search: string | undefined,
    skip: number | undefined,
    limit: number | undefined,
    token: FullVerifiedToken,
  ): Promise<Application[]> {
    return this._findApplications({ ...allowedAppsFilter(token, '_id'), ...this._nameFilter(search) }, skip, limit);
  }

  /** Every application whose name contains `search`, permitted or not. */
  public async getAllNoPermissions(
    search: string | undefined,
    skip: number | undefined,
    limit: number | undefined,
  ): Promise<Application[]> {
    return this._findApplications(this._nameFilter(search), skip, limit);
  }

  /** One permitted application; 404 when it does not exist or is not permitted. */
  public async findOne(id: string, token: FullVerifiedToken): Promise<Application> {
    const applicationId = this._allowedId(id, token);
    const application = applicationId
      ? await this._applicationModel.findById(applicationId).lean<Application>().exec()
      : null;
    if (!application) {
      throw new NotFoundException('Application not found');
    }
    return application;
  }

  /** Messages of the application whose content contains the phrase, newest first; `[]` when not permitted. */
  public async search(
    applicationId: string,
    phrase: string,
    skip: number | undefined,
    limit: number | undefined,
    token: FullVerifiedToken,
  ): Promise<Message[]> {
    const allowedId = this._allowedId(applicationId, token);
    if (!allowedId) {
      return [];
    }
    return this._messageModel
      .find(this._messageFilter(allowedId, phrase))
      .sort({ sent_datetime: -1, _id: -1 })
      .skip(skip ?? 0)
      .limit(limit ?? APPLICATION_SEARCH_DEFAULT_LIMIT)
      .lean<Message[]>()
      .exec();
  }

  /** How many messages `search` matches in all; `null` when not permitted. */
  public async searchCount(
    applicationId: string,
    phrase: string,
    token: FullVerifiedToken,
  ): Promise<ApplicationSearchCount> {
    const allowedId = this._allowedId(applicationId, token);
    if (!allowedId) {
      return null;
    }
    return { count: await this._messageModel.countDocuments(this._messageFilter(allowedId, phrase)).exec() };
  }

  private async _findApplications(
    filter: Record<string, unknown>,
    skip: number | undefined,
    limit: number | undefined,
  ): Promise<Application[]> {
    const query = this._applicationModel
      .find(filter)
      .sort({ name: 1, _id: 1 })
      .skip(skip ?? 0);
    return (limit === undefined ? query : query.limit(limit)).lean<Application[]>().exec();
  }

  /** Case-insensitive "name contains `search`"; matches all when `search` is empty. */
  private _nameFilter(search: string | undefined): Record<string, unknown> {
    const text = search?.trim();
    return text ? { name: { $regex: escapeRegex(text), $options: 'i' } } : {};
  }

  /** The id as an ObjectId when it is valid and permitted, otherwise `null`. */
  private _allowedId(id: string, token: FullVerifiedToken): Types.ObjectId | null {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    const applicationId = new Types.ObjectId(id);
    return isAppAllowed(token, applicationId) ? applicationId : null;
  }

  private _messageFilter(applicationId: Types.ObjectId, phrase: string): Record<string, unknown> {
    return { application: applicationId, ...contentFilter(phrase.trim()) };
  }
}
