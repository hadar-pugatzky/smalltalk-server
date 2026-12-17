import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../../shared/auth/current-user.decorator';
import type { AuthUser } from '../../shared/auth/types/auth.types';
import { pickBody } from '../../shared/utils/owned-document.util';
import { AlertService } from './alert.service';
import { ALERT_FIELDS, ALERT_REQUIRED } from './consts/alert.consts';
import { AlertDto } from './types/alert.types';

/** The user's alerts on saved searches. Someone else's alert is a 404. */
@Controller('alert')
export class AlertController {
  public constructor(private readonly _alertService: AlertService) {}

  @Get()
  public async list(@CurrentUser() user: AuthUser): Promise<AlertDto[]> {
    return this._alertService.list(user);
  }

  @Post()
  public async create(@CurrentUser() user: AuthUser, @Body() body: unknown): Promise<AlertDto> {
    return this._alertService.create(user, pickBody(body, ALERT_FIELDS, ALERT_REQUIRED));
  }

  @Patch(':id')
  public async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<AlertDto> {
    return this._alertService.update(user, id, pickBody(body, ALERT_FIELDS));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async remove(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    return this._alertService.remove(user, id);
  }
}
