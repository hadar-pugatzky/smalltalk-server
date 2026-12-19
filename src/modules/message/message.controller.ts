import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { FullMessageDto, MessageDto } from './dto/message.dto';
import { FirstMessagesDto } from './dto/first-messages.dto';
import { FullBatchDto } from './dto/full-batch.dto';
import { GetMessagesDto } from './dto/get-messages.dto';
import { HasMoreDto } from './dto/has-more.dto';
import { LastMessageDto } from './dto/last-message.dto';
import { NeighborsDto } from './dto/neighbors.dto';
import { TranslateBodyDto } from './dto/translate-body.dto';
import { TranslateQueryDto } from './dto/translate-query.dto';
import { TranslateTextDto } from './dto/translate-text.dto';
import { UpdateReadsDto } from './dto/update-reads.dto';
import { MessageService } from './message.service';
import { TranslationService } from './translation.service';
import { HasMore, ReadsByMessage, UpdateReadsResult } from './types/message.types';

/** Messages, read receipts and translation. */
@Controller('message')
export class MessageController {
  public constructor(
    private readonly _messageService: MessageService,
    private readonly _translationService: TranslationService,
  ) {}

  @Get()
  public async getAll(
    @Query() query: GetMessagesDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<MessageDto[]> {
    const { chatRoomId, fromDatetime, toDatetime, skip, limit } = query;
    return this._messageService.getAll(chatRoomId, fromDatetime, toDatetime, skip, limit, token);
  }

  @Get('first-messages')
  public async getFirst(
    @Query() query: FirstMessagesDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<MessageDto[]> {
    const { chatRoomId, fromDatetime, toDatetime, limit } = query;
    return this._messageService.getFirst(chatRoomId, fromDatetime, toDatetime, limit, token);
  }

  @Get('last-message')
  public async getLast(
    @Query() query: LastMessageDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<MessageDto | null> {
    const { chatRoomId } = query;
    return this._messageService.getLast(chatRoomId, token);
  }

  @Get('neighbors')
  public async getNeighbors(
    @Query() query: NeighborsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<MessageDto[]> {
    const { messageId, chatroomId, applicationId, direction, fromDatetime, toDatetime, limit } = query;
    return this._messageService.getNeighbors(
      messageId,
      chatroomId,
      applicationId,
      direction,
      fromDatetime,
      toDatetime,
      limit,
      token,
    );
  }

  @Get('has-more')
  public async hasMore(
    @Query() query: HasMoreDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<HasMore> {
    const { chatRoomId, fromDatetime, toDatetime } = query;
    return this._messageService.hasMore(chatRoomId, fromDatetime, toDatetime, token);
  }

  @Get('full/:id')
  public async getFull(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<FullMessageDto | null> {
    return this._messageService.getFull(id, token);
  }

  @Post('full/batch')
  @HttpCode(HttpStatus.OK)
  public async getFullBatch(
    @Body() body: FullBatchDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<FullMessageDto[]> {
    const { messagesIds } = body;
    return this._messageService.getFullBatch(messagesIds, token);
  }

  @Post('update-reads')
  @HttpCode(HttpStatus.OK)
  public async updateReads(
    @Body() body: UpdateReadsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<UpdateReadsResult> {
    const { messageIds } = body;
    return this._messageService.updateReads(messageIds, token);
  }

  @Get('get-reads/:messageIds')
  public async getReads(
    @Param('messageIds') messageIds: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ReadsByMessage> {
    return this._messageService.getReads(messageIds, token);
  }

  @Get('translate')
  public translate(@Query() query: TranslateQueryDto): string[] {
    const { data } = query;
    return this._translationService.translateAll(data);
  }

  @Get('translate/text')
  public translateText(@Query() query: TranslateTextDto): string {
    const { data } = query;
    return this._translationService.translateOne(data);
  }

  @Post('translate/new')
  @HttpCode(HttpStatus.OK)
  public translateNew(@Body() body: TranslateBodyDto): string[] {
    const { data } = body;
    return this._translationService.translateAll(data);
  }

  /** The "1234" translator. */
  @Post('translate/1234')
  @HttpCode(HttpStatus.OK)
  public translate1234(@Body() body: TranslateBodyDto): string[] {
    const { data } = body;
    return this._translationService.translateAll(data);
  }
}
