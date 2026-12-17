import { Controller, Get } from '@nestjs/common';
import { CorpusService } from './corpus.service';
import { CorpusDto } from './types/corpus.types';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';

@Controller()
export class CorpusController {
  public constructor(private readonly _corpusService: CorpusService) {}

  /** Everything the client loads at startup, limited to the user's allowed apps. Temporary: see CLAUDE.md. */
  @Get('bootstrap')
  public async getBootstrap(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<CorpusDto> {
    return this._corpusService.getCorpus(token);
  }
}
