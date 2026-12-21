import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { PagingDto } from '../../shared/dto/paging.dto';
import { AlertRule } from '../../shared/schemas/alert-rule.schema';
import { AlertRuleService } from './alert-rule.service';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto';
import { EditAlertRuleDto } from './dto/edit-alert-rule.dto';

/** Alert rules: what the alert service alerts on. */
@Controller('alert-rule')
export class AlertRuleController {
  public constructor(private readonly _alertRuleService: AlertRuleService) {}

  @Get()
  public async getAll(
    @Query() paging: PagingDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AlertRule[]> {
    return this._alertRuleService.getAll(paging, token);
  }

  @Get('nameExists/:name')
  public async nameExists(@Param('name') name: string): Promise<boolean> {
    return this._alertRuleService.nameExists(name);
  }

  @Post('create')
  public async create(
    @Body() body: CreateAlertRuleDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AlertRule> {
    return this._alertRuleService.create(body, token);
  }

  /** Returns the rule as it was before. */
  @Put('edit')
  public async edit(
    @Body() body: EditAlertRuleDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AlertRule | null> {
    return this._alertRuleService.edit(body, token);
  }

  @Delete(':name')
  public async remove(
    @Param('name') name: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AlertRule | null> {
    return this._alertRuleService.remove(name, token);
  }
}
