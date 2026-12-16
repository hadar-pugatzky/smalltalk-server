import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { VECTAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { Capsule } from '../../shared/schemas/capsule.schema';
import { CAPSULE_PROJECTION } from './consts/capsule.consts';
import { BaseCapsule, CapsuleBulkResult, CapsuleSearchParams, CapsuleWithTerms } from './types/capsule.types';
import { rankCapsules, toBaseCapsule, toCapsuleWithTerms } from './utils/capsule.util';

/** Capsules, read straight from the `vectavor` database. Nothing is cached. */
@Injectable()
export class CapsuleService {
  public constructor(@InjectModel(Capsule.name, VECTAVOR_CONNECTION) private readonly _capsuleModel: Model<Capsule>) {}

  public async search({ searchQuery, skip, limit }: CapsuleSearchParams): Promise<BaseCapsule[]> {
    const all = await this._capsuleModel.find({}, CAPSULE_PROJECTION).sort({ _id: 1 }).lean<Capsule[]>().exec();
    const start = skip ?? 0;
    const end = limit === undefined ? undefined : start + limit;
    return rankCapsules(all, searchQuery).slice(start, end).map(toBaseCapsule);
  }

  public async findOne(id: string): Promise<CapsuleWithTerms> {
    const capsule = await this._capsuleModel.findOne({ originId: id }, CAPSULE_PROJECTION).lean<Capsule>().exec();
    if (!capsule) {
      throw new NotFoundException('Capsule not found');
    }
    return toCapsuleWithTerms(capsule);
  }

  public async findBulk(ids: string[]): Promise<CapsuleBulkResult> {
    const found = await this._capsuleModel
      .find({ originId: { $in: ids } }, CAPSULE_PROJECTION)
      .lean<Capsule[]>()
      .exec();
    const byId = new Map(found.map((capsule) => [capsule.originId, capsule]));
    return {
      capsules: ids.flatMap((id) => {
        const capsule = byId.get(id);
        return capsule ? [toCapsuleWithTerms(capsule)] : [];
      }),
      missing: ids.filter((id) => !byId.has(id)),
    };
  }
}
