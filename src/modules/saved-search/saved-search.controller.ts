import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../../shared/auth/current-user.decorator';
import type { AuthUser } from '../../shared/auth/types/auth.types';
import { pickBody } from '../../shared/utils/owned-document.util';
import { SAVED_SEARCH_FIELDS, SAVED_SEARCH_REQUIRED } from './consts/saved-search.consts';
import { SavedSearchService } from './saved-search.service';
import { SavedSearchDto } from './types/saved-search.types';

/** The user's saved searches (plus the team's shared ones). Only the owner may change or delete one. */
@Controller('saved-search')
export class SavedSearchController {
  public constructor(private readonly _savedSearchService: SavedSearchService) {}

  @Get()
  public async list(@CurrentUser() user: AuthUser): Promise<SavedSearchDto[]> {
    return this._savedSearchService.list(user);
  }

  @Post()
  public async create(@CurrentUser() user: AuthUser, @Body() body: unknown): Promise<SavedSearchDto> {
    return this._savedSearchService.create(user, pickBody(body, SAVED_SEARCH_FIELDS, SAVED_SEARCH_REQUIRED));
  }

  /** 404 when the id is not one of the user's own searches. */
  @Patch(':id')
  public async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<SavedSearchDto> {
    return this._savedSearchService.update(user, id, pickBody(body, SAVED_SEARCH_FIELDS));
  }

  /** Also deletes the user's alerts and queues on this search. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async remove(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    return this._savedSearchService.remove(user, id);
  }
}
