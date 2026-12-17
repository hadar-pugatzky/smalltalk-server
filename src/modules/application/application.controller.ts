import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { Application } from '../../shared/schemas/application.schema';
import { Message } from '../../shared/schemas/message.schema';
import { ApplicationService } from './application.service';
import { SearchCountDto } from './dto/search-count.dto';
import { GetAllDto } from './dto/get-all.dto';
import { SearchDto } from './dto/search-messages.dto';
import { ApplicationSearchCount } from './types/application.types';

/** Applications (the apps messages come from). An application the user may not see is a 404. */
@Controller('application')
export class ApplicationController {
  public constructor(private readonly _applicationService: ApplicationService) {}

  /** The user's permitted applications. */
  @Get()
  public async getAll(
    @Query() query: GetAllDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<Application[]> {
    const { search, skip, limit } = query;
    return this._applicationService.getAll(search, skip, limit, token);
  }

  /** Every application, not limited to the permitted ones. */
  @Get('all')
  public async getAllNoPermissions(@Query() query: GetAllDto): Promise<Application[]> {
    const { search, skip, limit } = query;
    return this._applicationService.getAllNoPermissions(search, skip, limit);
  }

  /** Messages of `applicationId` containing `phrase` (case-insensitive), newest first, paged; `[]` when not permitted. */
  @Get('search')
  public async search(
    @Query() query: SearchDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<Message[]> {
    const { applicationId, phrase, skip, limit } = query;
    return this._applicationService.search(applicationId, phrase, skip, limit, token);
  }

  /** `{ count }` of the messages `search` matches; `null` when not permitted (written by hand: Nest sends `null` as an empty body). */
  @Get('search/count')
  public async searchCount(
    @Query() query: SearchCountDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
    @Res() response: Response<ApplicationSearchCount>,
  ): Promise<void> {
    const { applicationId, phrase } = query;
    response.json(await this._applicationService.searchCount(applicationId, phrase, token));
  }

  /** One permitted application; 404 otherwise. */
  @Get(':id')
  public async findOne(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<Application> {
    return this._applicationService.findOne(id, token);
  }
}
