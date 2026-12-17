import { BadRequestException, Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { SEARCH_TYPES } from './consts/search.consts';
import { SearchService } from './search.service';
import type { SearchRequest } from './types/search.types';
import { SearchResult } from './types/search.types';

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** Message search: one endpoint for the client's four searches. */
@Controller('search')
export class SearchController {
  public constructor(private readonly _searchService: SearchService) {}

  /** A page of matching messages (newest first) and the total; see `SearchRequest`. */
  @Post()
  @HttpCode(HttpStatus.OK)
  public async search(
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
    @Body() body: SearchRequest,
  ): Promise<SearchResult> {
    this._validate(body);
    return this._searchService.search(token, body);
  }

  private _validate(body: SearchRequest | undefined): void {
    if (!body || !SEARCH_TYPES.includes(body.type)) {
      throw new BadRequestException(`type must be one of ${SEARCH_TYPES.join(', ')}`);
    }
    if (!body.dateRange || typeof body.dateRange !== 'object') {
      throw new BadRequestException('dateRange is required: { from, to }');
    }
    if (body.type === 'chatSearch' && typeof body.chatId !== 'string') {
      throw new BadRequestException('chatSearch needs chatId');
    }
    if (body.type === 'combinedSearchQuery' && typeof body.contactId !== 'string') {
      throw new BadRequestException('combinedSearchQuery needs contactId');
    }
    if (body.appIds != null && !isStringArray(body.appIds)) {
      throw new BadRequestException('appIds must be string[] or null');
    }
    [body.chatIds, body.senderIds].forEach((ids) => {
      if (ids != null && !isStringArray(ids)) {
        throw new BadRequestException('chatIds and senderIds must be string[]');
      }
    });
  }
}
