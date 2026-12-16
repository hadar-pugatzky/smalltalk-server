import { Controller, Get, Query } from '@nestjs/common';
import { CapsulesService } from './capsules.service';
import { CapsuleDto } from './types/capsules.types';

@Controller('capsules')
export class CapsulesController {
  public constructor(private readonly _capsulesService: CapsulesService) {}

  /** Capsules whose name matches `q`; every capsule when `q` is empty or missing. */
  @Get()
  public async search(@Query('q') query: string = ''): Promise<CapsuleDto[]> {
    return this._capsulesService.search(query);
  }
}
