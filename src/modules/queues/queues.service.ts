import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter, isAppAllowed } from '../../shared/auth/utils/allowed-apps.util';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application } from '../../shared/schemas/application.schema';
import { Queue } from '../../shared/schemas/queue.schema';
import { StoredDocument } from '../../shared/types/owned-document.types';
import { definedFields } from '../../shared/utils/owned-document.util';
import { escapeRegex, toObjectId } from '../../shared/utils/query-filter.util';
import { toApplicationDto } from '../../shared/utils/wire-shape.util';
import { QUEUE_APPLICATION_OUT_OF_SCOPE, QUEUE_NOT_ADMIN, QUEUE_NOT_FOUND } from './consts/queues.consts';
import { GetQueuesDto } from './dto/get-queues.dto';
import { ListedQueueDto, QueueDto } from './dto/queue.dto';
import { SaveQueueDto } from './dto/save-queue.dto';
import { QueueChangesDto } from './dto/update-queue.dto';

function toQueueDto(queue: StoredDocument<Queue>): QueueDto {
  const id = queue._id.toHexString();
  return {
    _id: id,
    id,
    name: queue.name,
    query: queue.query,
    application: queue.application.toHexString(),
    admins: queue.admins,
    deletedAt: queue.deletedAt,
    createdAt: queue.createdAt,
    updatedAt: queue.updatedAt,
  };
}

/**
 * Queues, which are the saved searches. Everyone whose scope holds the application sees a queue; only its `admins`
 * change or delete it.
 */
@Injectable()
export class QueuesService {
  public constructor(
    @InjectModel(Queue.name, TAVOR_CONNECTION) private readonly _queueModel: Model<Queue>,
    @InjectModel(Application.name, WATSON_CONNECTION) private readonly _applicationModel: Model<Application>,
  ) {}

  /** Newest first. */
  public async getAll(query: GetQueuesDto, token: FullVerifiedToken): Promise<ListedQueueDto[]> {
    const { userMail, searchValue, application, skip, limit } = query;
    const name = searchValue?.trim();
    const queues = await this._queueModel
      .find({
        $and: [
          { deletedAt: null, ...allowedAppsFilter(token) },
          userMail ? { admins: userMail } : {},
          name ? { name: { $regex: escapeRegex(name), $options: 'i' } } : {},
          application ? { application: new Types.ObjectId(application) } : {},
        ],
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean<StoredDocument<Queue>[]>()
      .exec();
    const applications = await this._applicationModel
      .find({ _id: { $in: queues.map((queue) => queue.application) } })
      .lean<Application[]>()
      .exec();
    const applicationById = new Map(applications.map((found) => [found._id.toHexString(), toApplicationDto(found)]));
    return queues.map(toQueueDto).map((queue) => ({
      ...queue,
      application: applicationById.get(queue.application) ?? null,
    }));
  }

  public async save(fields: SaveQueueDto, token: FullVerifiedToken): Promise<QueueDto> {
    const { name, query, application, admins } = fields;
    return this._create(name, query, this._allowedApplication(application, token), admins);
  }

  /** Returns the queue as it was before the change. */
  public async update(id: string, changes: QueueChangesDto, token: FullVerifiedToken): Promise<QueueDto> {
    const { application, ...rest } = changes;
    return this._changeAsAdmin(
      id,
      {
        ...definedFields(rest),
        ...(application ? { application: this._allowedApplication(application, token) } : {}),
      },
      token,
    );
  }

  /** Soft delete; returns the queue as it was. */
  public async remove(id: string, token: FullVerifiedToken): Promise<QueueDto> {
    return this._changeAsAdmin(id, { deletedAt: new Date() }, token);
  }

  /** A copy with the user as its only admin. */
  public async duplicate(id: string, token: FullVerifiedToken): Promise<QueueDto> {
    const { name, query, application } = await this._findVisible(id, token);
    return this._create(`${name} - duplicated by ${token.username}`, query, application, [token.email]);
  }

  private async _create(
    name: string,
    query: Queue['query'],
    application: Types.ObjectId,
    admins: string[],
  ): Promise<QueueDto> {
    const created = await this._queueModel.create({ name, query, application, admins });
    return toQueueDto(created.toObject<StoredDocument<Queue>>());
  }

  private async _changeAsAdmin(id: string, changes: Partial<Queue>, token: FullVerifiedToken): Promise<QueueDto> {
    const queue = await this._findVisible(id, token);
    if (!queue.admins.includes(token.email)) {
      throw new ForbiddenException(QUEUE_NOT_ADMIN);
    }
    const previous = await this._queueModel
      .findOneAndUpdate(
        { _id: queue._id, admins: token.email, deletedAt: null },
        { $set: changes },
        { returnDocument: 'before' },
      )
      .lean<StoredDocument<Queue>>()
      .exec();
    if (!previous) {
      throw new NotFoundException(QUEUE_NOT_FOUND);
    }
    return toQueueDto(previous);
  }

  /** 404 when the queue is missing, deleted, or on an application outside the user's scope. */
  private async _findVisible(id: string, token: FullVerifiedToken): Promise<StoredDocument<Queue>> {
    const queueId = toObjectId(id);
    const queue = queueId
      ? await this._queueModel
          .findOne({ _id: queueId, deletedAt: null, ...allowedAppsFilter(token) })
          .lean<StoredDocument<Queue>>()
          .exec()
      : null;
    if (!queue) {
      throw new NotFoundException(QUEUE_NOT_FOUND);
    }
    return queue;
  }

  private _allowedApplication(id: string, token: FullVerifiedToken): Types.ObjectId {
    const application = new Types.ObjectId(id);
    if (!isAppAllowed(token, application)) {
      throw new ForbiddenException(QUEUE_APPLICATION_OUT_OF_SCOPE);
    }
    return application;
  }
}
