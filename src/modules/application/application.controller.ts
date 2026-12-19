import { Controller, Get, Param, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { ApplicationDto, PinnedApplicationDto } from './dto/application.dto';
import { MessageDto } from '../message/dto/message.dto';
import { ApplicationService } from './application.service';
import { SearchCountDto } from './dto/search-count.dto';
import { GetAllDto } from './dto/get-all.dto';
import { SearchDto } from './dto/search-messages.dto';
import type { ApplicationOne, ApplicationSearchCount } from './types/application.types';

/** Applications (the apps messages come from). */
@Controller('application')
export class ApplicationController {
  public constructor(private readonly _applicationService: ApplicationService) {}

  /** The user's permitted applications. */
  @Get()
  public async getAll(
    @Query() query: GetAllDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<PinnedApplicationDto[]> {
    const { search, skip, limit } = query;
    return this._applicationService.getAll(search, skip, limit, token);
  }

  /** Every application, not limited to the permitted ones. */
  @Get('all')
  public async getAllNoPermissions(@Query() query: GetAllDto): Promise<ApplicationDto[]> {
    const { search, skip, limit } = query;
    return this._applicationService.getAllNoPermissions(search, skip, limit);
  }

  /** Messages of `applicationId` containing `phrase` (case-insensitive), newest first, paged; `[]` when not permitted. */
  @Get('search')
  public async search(
    @Query() query: SearchDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<MessageDto[]> {
    const { applicationId, phrase, fromDatetime, toDatetime, skip, limit } = query;
    return this._applicationService.search(applicationId, phrase, fromDatetime, toDatetime, skip, limit, token);
  }

  /** `{ count }` of the messages `search` matches; `null` when not permitted. */
  @Get('search/count')
  public async searchCount(
    @Query() query: SearchCountDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ApplicationSearchCount> {
    const { applicationId, phrase, fromDatetime, toDatetime } = query;
    return this._applicationService.searchCount(applicationId, phrase, fromDatetime, toDatetime, token);
  }

  /** One application; `{}` outside the user's scope, `null` when missing. */
  @Get(':id')
  public async findOne(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ApplicationOne> {
    return this._applicationService.findOne(id, token);
  }
}
