import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { PinnedApplicationDto } from '../application/dto/application.dto';
import { PinnedService } from './pinned.service';
import { PinnedUserDto } from './dto/pinned.dto';

/** Pinning and unpinning applications and contacts. */
@Controller()
export class PinnedController {
  public constructor(private readonly _pinnedService: PinnedService) {}

  @Post('pinned-app/:id/toggle')
  @HttpCode(HttpStatus.OK)
  public async toggleApp(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<PinnedApplicationDto> {
    return this._pinnedService.toggleApp(id, token);
  }

  @Post('pinned-contact/:id/toggle')
  @HttpCode(HttpStatus.OK)
  public async toggleContact(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<PinnedUserDto> {
    return this._pinnedService.toggleContact(id, token);
  }
}
