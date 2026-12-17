import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { AlertService } from './alert.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';
import { AlertDto } from './types/alert.types';

/** The user's alerts on saved searches. Someone else's alert is a 404. */
@Controller('alert')
export class AlertController {
  public constructor(private readonly _alertService: AlertService) {}

  @Get()
  public async getAll(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<AlertDto[]> {
    return this._alertService.getAll(token);
  }

  @Post()
  public async create(
    @Body() body: CreateAlertDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AlertDto> {
    return this._alertService.create(body, token);
  }

  @Patch(':id')
  public async update(
    @Param('id') id: string,
    @Body() body: UpdateAlertDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AlertDto> {
    return this._alertService.update(id, body, token);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async remove(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<void> {
    return this._alertService.remove(id, token);
  }
}
