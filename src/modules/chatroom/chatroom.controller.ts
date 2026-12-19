import { Controller, Get, Param, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { ChatroomService } from './chatroom.service';
import { ChatroomDto, ChatroomSearchDto, CombinedSearchDto, UserMessagesDto } from './dto/chatroom.dto';
import { GetChatroomsDto } from './dto/get-chatrooms.dto';
import { SearchByUserDto } from './dto/search-by-user.dto';
import { SearchChatroomDto } from './dto/search-chatroom.dto';

/** Chatrooms and the searches across them. */
@Controller('chatroom')
export class ChatroomController {
  public constructor(private readonly _chatroomService: ChatroomService) {}

  @Get()
  public async getAll(
    @Query() query: GetChatroomsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ChatroomDto[]> {
    const { userIds, search, fromDatetime, toDatetime, skip, limit, sortBy, sortDirection } = query;
    return this._chatroomService.getAll(
      userIds,
      search,
      fromDatetime,
      toDatetime,
      skip,
      limit,
      sortBy,
      sortDirection,
      token,
    );
  }

  @Get('search')
  public async search(
    @Query() query: SearchChatroomDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ChatroomSearchDto> {
    const { chatRoomId, phrase, fromDatetime, toDatetime } = query;
    return this._chatroomService.search(chatRoomId, phrase, fromDatetime, toDatetime, token);
  }

  @Get('combined-search')
  public async combinedSearch(
    @Query() query: GetChatroomsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<CombinedSearchDto> {
    const { userIds, search, fromDatetime, toDatetime, skip, limit, sortBy, sortDirection } = query;
    return this._chatroomService.combinedSearch(
      userIds,
      search,
      fromDatetime,
      toDatetime,
      skip,
      limit,
      sortBy,
      sortDirection,
      token,
    );
  }

  @Get('combined-search/byUser')
  public async combinedSearchByUser(
    @Query() query: SearchByUserDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<UserMessagesDto> {
    const { userId, userIds, fromDatetime, toDatetime, skip, limit } = query;
    return this._chatroomService.combinedSearchByUser(userId, userIds, fromDatetime, toDatetime, skip, limit, token);
  }

  @Get(':id')
  public async getOne(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ChatroomDto | null> {
    return this._chatroomService.getOne(id, token);
  }
}
