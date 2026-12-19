import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter, isAppAllowed } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application } from '../../shared/schemas/application.schema';
import { Message } from '../../shared/schemas/message.schema';
import { ApplicationDto, PinnedApplicationDto } from './dto/application.dto';
import { MessageDto } from '../message/dto/message.dto';
import { toObjectId, windowFilter } from '../../shared/utils/query-filter.util';
import { toApplicationDto } from '../../shared/utils/wire-shape.util';
import { MessageShapeService } from '../message/message-shape.service';
import { PinnedService } from '../pinned/pinned.service';
import { contentFilter, escapeRegex } from '../search/utils/search-filter.util';
import { ApplicationOne, ApplicationSearchCount } from './types/application.types';

/** Applications and phrase search inside one of them, read from Watson. Nothing is cached. */
@Injectable()
export class ApplicationService {
  public constructor(
    @InjectModel(Application.name, WATSON_CONNECTION) private readonly _applicationModel: Model<Application>,
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
    private readonly _pinnedService: PinnedService,
    private readonly _messageShapeService: MessageShapeService,
  ) {}

  /** The user's permitted applications whose title contains `search`, by title, with their pins. */
  public async getAll(
    search: string | undefined,
    skip: number,
    limit: number,
    token: FullVerifiedToken,
  ): Promise<PinnedApplicationDto[]> {
    const filter = { ...allowedAppsFilter(token, '_id'), ...this._titleFilter(search) };
    const [applications, pinnedIds] = await Promise.all([
      this._findApplications(filter, skip, limit),
      this._pinnedService.pinnedIds('app', token),
    ]);
    return applications.map((application) => ({ ...application, isPinned: pinnedIds.has(application.id) }));
  }

  /** Every application whose title contains `search`, permitted or not. */
  public async getAllNoPermissions(search: string | undefined, skip: number, limit: number): Promise<ApplicationDto[]> {
    return this._findApplications(this._titleFilter(search), skip, limit);
  }

  public async findOne(id: string, token: FullVerifiedToken): Promise<ApplicationOne> {
    const applicationId = toObjectId(id);
    const application = applicationId
      ? await this._applicationModel.findById(applicationId).lean<Application>().exec()
      : null;
    if (!application) {
      return null;
    }
    return isAppAllowed(token, application._id) ? toApplicationDto(application) : {};
  }

  /** Messages in the window whose content contains the phrase, newest first; `[]` when the application is not permitted. */
  public async search(
    applicationId: string,
    phrase: string,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    skip: number,
    limit: number,
    token: FullVerifiedToken,
  ): Promise<MessageDto[]> {
    const allowedId = this._allowedId(applicationId, token);
    if (!allowedId) {
      return [];
    }
    const messages = await this._messageModel
      .find(this._messageFilter(allowedId, phrase, fromDatetime, toDatetime))
      .sort({ sent_datetime: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean<Message[]>()
      .exec();
    return this._messageShapeService.toDtos(messages, token);
  }

  /** How many messages `search` matches in all; `null` when not permitted. */
  public async searchCount(
    applicationId: string,
    phrase: string,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    token: FullVerifiedToken,
  ): Promise<ApplicationSearchCount> {
    const allowedId = this._allowedId(applicationId, token);
    if (!allowedId) {
      return null;
    }
    const filter = this._messageFilter(allowedId, phrase, fromDatetime, toDatetime);
    return { count: await this._messageModel.countDocuments(filter).exec() };
  }

  private async _findApplications(
    filter: Record<string, unknown>,
    skip: number,
    limit: number,
  ): Promise<ApplicationDto[]> {
    const applications = await this._applicationModel
      .find(filter)
      .sort({ title: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean<Application[]>()
      .exec();
    return applications.map(toApplicationDto);
  }

  /** Case-insensitive "title contains `search`"; matches all when `search` is empty. */
  private _titleFilter(search: string | undefined): Record<string, unknown> {
    const text = search?.trim();
    return text ? { title: { $regex: escapeRegex(text), $options: 'i' } } : {};
  }

  /** The id as an ObjectId when it is valid and permitted, otherwise `null`. */
  private _allowedId(id: string, token: FullVerifiedToken): Types.ObjectId | null {
    const applicationId = toObjectId(id);
    return applicationId && isAppAllowed(token, applicationId) ? applicationId : null;
  }

  private _messageFilter(
    applicationId: Types.ObjectId,
    phrase: string,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
  ): Record<string, unknown> {
    return {
      application: applicationId,
      ...contentFilter(phrase.trim()),
      ...windowFilter(fromDatetime, toDatetime),
    };
  }
}
