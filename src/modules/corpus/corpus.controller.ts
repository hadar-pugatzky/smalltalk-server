import { Controller, Get } from '@nestjs/common';
import { CorpusService } from './corpus.service';
import { CorpusDto } from './types/corpus.types';
import { CurrentUser } from '../../shared/auth/current-user.decorator';
import type { AuthUser } from '../../shared/auth/types/auth.types';

@Controller()
export class CorpusController {
  public constructor(private readonly _corpusService: CorpusService) {}

  /** Everything the client loads at startup, limited to the user's allowed apps. Temporary: see CLAUDE.md. */
  @Get('bootstrap')
  public async getBootstrap(@CurrentUser() user: AuthUser): Promise<CorpusDto> {
    return this._corpusService.getCorpus(user);
  }
}
