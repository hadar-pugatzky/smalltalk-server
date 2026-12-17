import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { CreateSavedSearchDto } from './dto/create-saved-search.dto';
import { UpdateSavedSearchDto } from './dto/update-saved-search.dto';
import { SavedSearchService } from './saved-search.service';
import { SavedSearchDto } from './types/saved-search.types';

/** The user's saved searches (plus the team's shared ones). Only the owner may change or delete one. */
@Controller('saved-search')
export class SavedSearchController {
  public constructor(private readonly _savedSearchService: SavedSearchService) {}

  @Get()
  public async getAll(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<SavedSearchDto[]> {
    return this._savedSearchService.getAll(token);
  }

  @Post()
  public async create(
    @Body() body: CreateSavedSearchDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<SavedSearchDto> {
    return this._savedSearchService.create(body, token);
  }

  /** 404 when the id is not one of the user's own searches. */
  @Patch(':id')
  public async update(
    @Param('id') id: string,
    @Body() body: UpdateSavedSearchDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<SavedSearchDto> {
    return this._savedSearchService.update(id, body, token);
  }

  /** Also deletes the user's alerts and queues on this search. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async remove(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<void> {
    return this._savedSearchService.remove(id, token);
  }
}
