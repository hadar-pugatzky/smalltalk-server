import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Queue } from '../../shared/schemas/queue.schema';
import { QueueSeen } from '../../shared/schemas/queue-seen.schema';
import { StoredDocument } from '../../shared/types/owned-document.types';
import { createOwn, removeOwn, toOwnedDto, updateOwn, visibleFilter } from '../../shared/utils/owned-document.util';
import { SEEN_BY_ME } from './consts/queue.consts';
import { QueueDto, QueueSeenMap } from './types/queue.types';

/** Queues (the user's own plus the team's shared ones) and the team's seen marks, in our `smalltalk` database. */
@Injectable()
export class QueueService {
  public constructor(
    @InjectModel(Queue.name, TAVOR_CONNECTION) private readonly _queueModel: Model<Queue>,
    @InjectModel(QueueSeen.name, TAVOR_CONNECTION) private readonly _queueSeenModel: Model<QueueSeen>,
  ) {}

  /** In creation order: the board keeps its columns where they were. */
  public async list(user: AuthUser): Promise<QueueDto[]> {
    const documents = await this._queueModel
      .find(visibleFilter(user))
      .sort({ _id: 1 })
      .lean<StoredDocument<Queue>[]>()
      .exec();
    return documents.map((document) => toOwnedDto(document, user));
  }

  public async create(user: AuthUser, fields: Partial<Queue>): Promise<QueueDto> {
    return createOwn(this._queueModel, user, { ...fields, shared: false });
  }

  public async update(user: AuthUser, id: string, fields: Partial<Queue>): Promise<QueueDto> {
    return updateOwn(this._queueModel, user, id, fields);
  }

  public async remove(user: AuthUser, id: string): Promise<void> {
    return removeOwn(this._queueModel, user, id);
  }

  /** Every seen mark of the team; the user's own come back as `by: 'me'`. */
  public async seen(user: AuthUser): Promise<QueueSeenMap> {
    const records = await this._queueSeenModel.find().lean<QueueSeen[]>().exec();
    return records.reduce<QueueSeenMap>(
      (seenMap, record) => ({
        ...seenMap,
        [record.itemId]: { by: record.by === user.email ? SEEN_BY_ME : record.by, at: record.at },
      }),
      {},
    );
  }

  /** Marks items seen by the user; an item someone already marked keeps the first mark. */
  public async markSeen(user: AuthUser, itemIds: string[], at: string): Promise<void> {
    await this._queueSeenModel.bulkWrite(
      itemIds.map((itemId) => ({
        updateOne: { filter: { itemId }, update: { $setOnInsert: { itemId, by: user.email, at } }, upsert: true },
      })),
    );
  }

  /** Puts an item back in the queue for the whole team. */
  public async markUnseen(itemId: string): Promise<void> {
    await this._queueSeenModel.deleteOne({ itemId }).exec();
  }
}
