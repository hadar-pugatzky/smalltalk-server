import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { Preferences } from '../../shared/schemas/preferences.schema';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { PreferencesService } from './preferences.service';

@Controller('preferences')
export class PreferencesController {
  public constructor(private readonly _preferencesService: PreferencesService) {}

  @Get()
  public async get(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<Preferences> {
    return this._preferencesService.get(token);
  }

  @Post('update')
  @HttpCode(HttpStatus.OK)
  public async update(
    @Body() body: UpdatePreferencesDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<Preferences> {
    return this._preferencesService.update(body, token);
  }
}
