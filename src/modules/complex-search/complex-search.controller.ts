import { Body, Controller, Headers, HttpCode, HttpStatus, Param, Post, Res, Sse } from '@nestjs/common';
import type { Response } from 'express';
import { Observable } from 'rxjs';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { BackgroundSearchService } from './background-search.service';
import { ComplexSearchService } from './complex-search.service';
import { EVENT_STREAM_CONTENT_TYPE, SEARCH_ID_HEADER } from './consts/complex-search.consts';
import { BigSearchDto, QueuedSearchDto, SmallSearchRowDto } from './dto/complex-search.dto';
import { SearchBodyDto } from './dto/search-body.dto';
import { SmallSearchBodyDto } from './dto/small-search-body.dto';
import { TinySearchBodyDto } from './dto/tiny-search-body.dto';
import { BigSearchEvent } from './types/complex-search.types';

/** Big search finds chatrooms, small search expands the picked ones, tiny search expands one. */
@Controller('complex-search')
export class ComplexSearchController {
  public constructor(
    private readonly _complexSearchService: ComplexSearchService,
    private readonly _backgroundSearchService: BackgroundSearchService,
  ) {}

  /** Answers 202 with the search's id, or with its event stream when the request accepts one. */
  @Post('big-search-async')
  public startBigSearch(
    @Body() body: SearchBodyDto,
    @Headers('accept') accept: string | undefined,
    @Res() response: Response,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): void {
    const searchId = this._backgroundSearchService.start(body, token);
    response.setHeader(SEARCH_ID_HEADER, searchId);
    if (!accept?.includes(EVENT_STREAM_CONTENT_TYPE)) {
      const queued: QueuedSearchDto = { searchId, status: 'queued' };
      response.status(HttpStatus.ACCEPTED).json(queued);
      return;
    }
    response.writeHead(HttpStatus.OK, {
      'Content-Type': EVENT_STREAM_CONTENT_TYPE,
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    const subscription = this._backgroundSearchService.stream(searchId, token).subscribe({
      next: ({ type, data }) => response.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`),
      complete: () => response.end(),
    });
    response.on('close', () => subscription.unsubscribe());
  }

  @Sse('big-search-async/:searchId/stream')
  public streamBigSearch(
    @Param('searchId') searchId: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Observable<BigSearchEvent> {
    return this._backgroundSearchService.stream(searchId, token);
  }

  @Post('big-search-async/:searchId/stop')
  @HttpCode(HttpStatus.OK)
  public stopBigSearch(
    @Param('searchId') searchId: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): void {
    this._backgroundSearchService.stop(searchId, token);
  }

  @Post('big-search')
  @HttpCode(HttpStatus.OK)
  public async bigSearch(
    @Body() body: SearchBodyDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<BigSearchDto> {
    return this._complexSearchService.bigSearch(body, token);
  }

  @Post('small-search')
  @HttpCode(HttpStatus.OK)
  public async smallSearch(
    @Body() body: SmallSearchBodyDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<SmallSearchRowDto[]> {
    const { results, ...scope } = body;
    return this._complexSearchService.smallSearch(scope, results, token);
  }

  @Post('tiny-search')
  @HttpCode(HttpStatus.OK)
  public async tinySearch(
    @Body() body: TinySearchBodyDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<SmallSearchRowDto[]> {
    const { chatroom, ...scope } = body;
    return this._complexSearchService.smallSearch(scope, [chatroom], token);
  }
}
