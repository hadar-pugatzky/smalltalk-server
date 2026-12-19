import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { CreateQueueDto } from './dto/create-queue.dto';
import { MarkSeenDto } from './dto/mark-seen.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';
import { QueueService } from './queue.service';
import { QueueDto } from './dto/queue.dto';
import { QueueSeenMap } from './types/queue.types';

/** Queues on saved searches, and which queue items the team has seen. */
@Controller('queue')
export class QueueController {
  public constructor(private readonly _queueService: QueueService) {}

  @Get()
  public async getAll(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<QueueDto[]> {
    return this._queueService.getAll(token);
  }

  /** Seen marks by item id (declared before `:id` routes). */
  @Get('seen')
  public async getSeen(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<QueueSeenMap> {
    return this._queueService.getSeen(token);
  }

  @Post('seen')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async markSeen(
    @Body() body: MarkSeenDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<void> {
    const { itemIds, at } = body;
    return this._queueService.markSeen(itemIds, at, token);
  }

  @Delete('seen/:itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async markUnseen(@Param('itemId') itemId: string): Promise<void> {
    return this._queueService.markUnseen(itemId);
  }

  @Post()
  public async create(
    @Body() body: CreateQueueDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<QueueDto> {
    return this._queueService.create(body, token);
  }

  /** 404 when the id is not one of the user's own queues. */
  @Patch(':id')
  public async update(
    @Param('id') id: string,
    @Body() body: UpdateQueueDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<QueueDto> {
    return this._queueService.update(id, body, token);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async remove(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<void> {
    return this._queueService.remove(id, token);
  }
}
