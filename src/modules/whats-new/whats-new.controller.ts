import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { WhatsNew } from './types/whats-new.types';
import { WhatsNewService } from './whats-new.service';

@Controller('whats-new')
export class WhatsNewController {
  public constructor(private readonly _whatsNewService: WhatsNewService) {}

  @Get()
  public async get(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<WhatsNew> {
    return this._whatsNewService.get(token);
  }

  @Post('acknowledge')
  @HttpCode(HttpStatus.OK)
  public async acknowledge(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<true> {
    return this._whatsNewService.acknowledge(token);
  }
}
