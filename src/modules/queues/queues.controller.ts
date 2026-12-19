import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { DuplicateQueueDto } from './dto/duplicate-queue.dto';
import { GetQueuesDto } from './dto/get-queues.dto';
import { ListedQueueDto, QueueDto } from './dto/queue.dto';
import { SaveQueueDto } from './dto/save-queue.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';
import { QueuesService } from './queues.service';

/** Queues = saved searches. */
@Controller('queues')
export class QueuesController {
  public constructor(private readonly _queuesService: QueuesService) {}

  @Get()
  public async getAll(
    @Query() query: GetQueuesDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ListedQueueDto[]> {
    return this._queuesService.getAll(query, token);
  }

  @Post('save')
  public async save(
    @Body() body: SaveQueueDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<QueueDto> {
    return this._queuesService.save(body, token);
  }

  @Post('duplicate')
  public async duplicate(
    @Body() body: DuplicateQueueDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<QueueDto> {
    return this._queuesService.duplicate(body.queueId, token);
  }

  /** The id comes from the body, the path's is ignored. Returns the queue as it was before. */
  @Patch(':id')
  public async update(
    @Body() body: UpdateQueueDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<QueueDto> {
    const { id, queueChanges } = body;
    return this._queuesService.update(id, queueChanges, token);
  }

  @Delete(':id')
  public async remove(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<QueueDto> {
    return this._queuesService.remove(id, token);
  }
}
