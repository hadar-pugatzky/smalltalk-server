import { Controller, Get } from '@nestjs/common';
import { CorpusService } from './corpus.service';
import { CorpusDto } from './types/corpus.types';

@Controller()
export class CorpusController {
  public constructor(private readonly _corpusService: CorpusService) {}

  /** The whole corpus the client loads at startup. */
  @Get('bootstrap')
  public async getBootstrap(): Promise<CorpusDto> {
    return this._corpusService.getCorpus();
  }
}
