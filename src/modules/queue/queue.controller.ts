import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../../shared/auth/current-user.decorator';
import type { AuthUser } from '../../shared/auth/types/auth.types';
import { pickBody } from '../../shared/utils/owned-document.util';
import { QUEUE_FIELDS, QUEUE_REQUIRED } from './consts/queue.consts';
import { QueueService } from './queue.service';
import { MarkSeenRequest, QueueDto, QueueSeenMap } from './types/queue.types';

/** Queues on saved searches, and which queue items the team has seen. */
@Controller('queue')
export class QueueController {
  public constructor(private readonly _queueService: QueueService) {}

  @Get()
  public async list(@CurrentUser() user: AuthUser): Promise<QueueDto[]> {
    return this._queueService.list(user);
  }

  /** Seen marks by item id (declared before `:id` routes). */
  @Get('seen')
  public async seen(@CurrentUser() user: AuthUser): Promise<QueueSeenMap> {
    return this._queueService.seen(user);
  }

  @Post('seen')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async markSeen(@CurrentUser() user: AuthUser, @Body() body: unknown): Promise<void> {
    const request = pickBody<MarkSeenRequest>(body, { itemIds: 'stringArray', at: 'string' }, ['itemIds', 'at']);
    if (!request.itemIds?.length) {
      throw new BadRequestException('itemIds must not be empty');
    }
    return this._queueService.markSeen(user, request.itemIds, request.at ?? '');
  }

  @Delete('seen/:itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async markUnseen(@Param('itemId') itemId: string): Promise<void> {
    return this._queueService.markUnseen(itemId);
  }

  @Post()
  public async create(@CurrentUser() user: AuthUser, @Body() body: unknown): Promise<QueueDto> {
    return this._queueService.create(user, pickBody(body, QUEUE_FIELDS, QUEUE_REQUIRED));
  }

  /** 404 when the id is not one of the user's own queues. */
  @Patch(':id')
  public async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<QueueDto> {
    return this._queueService.update(user, id, pickBody(body, QUEUE_FIELDS));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async remove(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    return this._queueService.remove(user, id);
  }
}
