import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Queue } from '../../shared/schemas/queue.schema';
import { QueueSeen } from '../../shared/schemas/queue-seen.schema';
import { StoredDocument } from '../../shared/types/owned-document.types';
import { createOwn, removeOwn, toOwnedDto, updateOwn, visibleFilter } from '../../shared/utils/owned-document.util';
import { SEEN_BY_ME } from './consts/queue.consts';
import { CreateQueueDto } from './dto/create-queue.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';
import { QueueDto } from './dto/queue.dto';
import { QueueSeenMap } from './types/queue.types';

/** Queues (the user's own plus the team's shared ones) and the team's seen marks, in our `smalltalk` database. */
@Injectable()
export class QueueService {
  public constructor(
    @InjectModel(Queue.name, TAVOR_CONNECTION) private readonly _queueModel: Model<Queue>,
    @InjectModel(QueueSeen.name, TAVOR_CONNECTION) private readonly _queueSeenModel: Model<QueueSeen>,
  ) {}

  /** In creation order: the board keeps its columns where they were. */
  public async getAll(token: FullVerifiedToken): Promise<QueueDto[]> {
    const documents = await this._queueModel
      .find(visibleFilter(token))
      .sort({ _id: 1 })
      .lean<StoredDocument<Queue>[]>()
      .exec();
    return documents.map((document) => toOwnedDto(document, token));
  }

  public async create(fields: CreateQueueDto, token: FullVerifiedToken): Promise<QueueDto> {
    return createOwn(this._queueModel, { ...fields, shared: false }, token);
  }

  public async update(id: string, fields: UpdateQueueDto, token: FullVerifiedToken): Promise<QueueDto> {
    return updateOwn(this._queueModel, id, fields, token);
  }

  public async remove(id: string, token: FullVerifiedToken): Promise<void> {
    return removeOwn(this._queueModel, id, token);
  }

  /** Every seen mark of the team; the user's own come back as `by: 'me'`. */
  public async getSeen(token: FullVerifiedToken): Promise<QueueSeenMap> {
    const records = await this._queueSeenModel.find().lean<QueueSeen[]>().exec();
    return records.reduce<QueueSeenMap>(
      (seenMap, record) => ({
        ...seenMap,
        [record.itemId]: { by: record.by === token.email ? SEEN_BY_ME : record.by, at: record.at },
      }),
      {},
    );
  }

  /** Marks items seen by the user; an item someone already marked keeps the first mark. */
  public async markSeen(itemIds: string[], at: string, token: FullVerifiedToken): Promise<void> {
    await this._queueSeenModel.bulkWrite(
      itemIds.map((itemId) => ({
        updateOne: { filter: { itemId }, update: { $setOnInsert: { itemId, by: token.email, at } }, upsert: true },
      })),
    );
  }

  /** Puts an item back in the queue for the whole team. */
  public async markUnseen(itemId: string): Promise<void> {
    await this._queueSeenModel.deleteOne({ itemId }).exec();
  }
}
