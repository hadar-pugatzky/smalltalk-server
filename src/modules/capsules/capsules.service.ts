import { Inject, Injectable } from '@nestjs/common';
import { CapsuleDto } from './types/capsules.types';
import { rankCapsules } from './utils/capsules-rank.util';
import { COLLECTIONS } from '../../shared/consts/collections.consts';
import { CollectionRepository, repositoryToken } from '../../shared/repositories/collection.repository';

@Injectable()
export class CapsulesService {
  public constructor(
    @Inject(repositoryToken(COLLECTIONS.capsules)) private readonly _repository: CollectionRepository<CapsuleDto>,
  ) {}

  public async search(query: string): Promise<CapsuleDto[]> {
    return rankCapsules(await this._repository.findAll(), query);
  }
}
