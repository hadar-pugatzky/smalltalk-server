import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { PagingDto } from '../../shared/dto/paging.dto';
import { AlertNotification } from '../../shared/schemas/alert-notification.schema';
import { AlertService } from './alert.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';
import { AlertDto } from './dto/alert.dto';

/** The user's alerts on saved searches. Someone else's alert is a 404. */
@Controller('alert')
export class AlertController {
  public constructor(private readonly _alertService: AlertService) {}

  /** The notifications: messages that matched an alert rule. */
  @Get()
  public async getAll(
    @Query() paging: PagingDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AlertNotification[]> {
    return this._alertService.getAll(paging, token);
  }

  @Get('notReadenCount')
  public async getNotReadenCount(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<number> {
    return this._alertService.getNotReadenCount(token);
  }

  /** Returns the notification as it was before. `isReaden: false` marks it unread again; not in the reference. */
  @Post('markReaden')
  public async markReaden(
    @Body('alertId') alertId: string,
    @Body('isReaden') isReaden: boolean | undefined,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AlertNotification | null> {
    return this._alertService.markReaden(alertId, isReaden !== false, token);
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
