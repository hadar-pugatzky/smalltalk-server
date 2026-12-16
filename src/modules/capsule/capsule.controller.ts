import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CapsuleService } from './capsule.service';
import { BaseCapsule, CapsuleBulkResult, CapsuleWithTerms } from './types/capsule.types';
import type { CapsuleBulkRequest } from './types/capsule.types';

/** Capsules (named OR-sets of words), read from the `vectavor` database. */
@Controller('capsule')
export class CapsuleController {
  public constructor(private readonly _capsuleService: CapsuleService) {}

  /** Capsules whose name matches `searchQuery` (all when empty), paged with `skip` / `limit`. No terms. */
  @Get()
  public async search(
    @Query('searchQuery') searchQuery?: string,
    @Query('skip', new ParseIntPipe({ optional: true })) skip?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ): Promise<BaseCapsule[]> {
    return this._capsuleService.search({ searchQuery, skip, limit });
  }

  /** The capsules with these ids, with their terms, plus the ids not found. */
  @Post('bulk')
  @HttpCode(HttpStatus.OK)
  public async findBulk(@Body() body: CapsuleBulkRequest): Promise<CapsuleBulkResult> {
    const ids: unknown = body?.ids;
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
      throw new BadRequestException('Body must be { ids: string[] }');
    }
    return this._capsuleService.findBulk(ids);
  }

  /** One capsule with its terms; 404 when not found. */
  @Get(':id')
  public async findOne(@Param('id') id: string): Promise<CapsuleWithTerms> {
    return this._capsuleService.findOne(id);
  }
}
