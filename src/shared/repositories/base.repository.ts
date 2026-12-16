import { Model, QueryFilter } from 'mongoose';

/** Hides Mongo's internal fields (and the seed position) from every response. */
const PUBLIC_PROJECTION = { _id: 0, __v: 0, order: 0 };

/** Read/replace access to one collection; documents come back as plain objects, in seed order. */
export abstract class BaseRepository<T> {
  protected constructor(protected readonly _model: Model<T>) {}

  public async findAll(filter: QueryFilter<T> = {}): Promise<T[]> {
    return this._model.find(filter, PUBLIC_PROJECTION).sort({ order: 1 }).lean<T[]>().exec();
  }

  /** Drops every document and inserts `documents`, stamping each with its position as `order`. */
  public async replaceAll(documents: T[]): Promise<void> {
    await this._model.deleteMany({}).exec();
    if (documents.length) {
      await this._model.insertMany(documents.map((document, order) => ({ ...document, order })));
    }
  }
}
