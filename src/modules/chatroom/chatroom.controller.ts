import { Controller, Get, Param, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { ChatroomService } from './chatroom.service';
import { GetChatroomDto } from './dto/get-chatroom.dto';
import { GetChatroomsDto } from './dto/get-chatrooms.dto';
import { GetMessagesDto } from './dto/get-messages.dto';
import { ChatGallery, ChatroomList, ChatroomOne, MessagePage } from './types/chatroom.types';

/** Chat rooms, their messages (paged) and their files. A room the user may not see is a 404. */
@Controller('chatroom')
export class ChatroomController {
  public constructor(private readonly _chatroomService: ChatroomService) {}

  /** The visible chats in the scope (and the user's, with `userId`), newest first, plus the people they mention. */
  @Get()
  public async getAll(
    @Query() query: GetChatroomsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ChatroomList> {
    const { userId, appIds, from, to } = query;
    return this._chatroomService.getAll(userId, appIds, from, to, token);
  }

  /** How many visible chats each application has, by application id. */
  @Get('count-by-app')
  public async countByApp(@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken): Promise<Record<string, number>> {
    return this._chatroomService.countByApp(token);
  }

  @Get(':id')
  public async getOne(
    @Param('id') id: string,
    @Query() query: GetChatroomDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ChatroomOne> {
    const { userId } = query;
    return this._chatroomService.getOne(id, userId, token);
  }

  /** One page of messages: the newest, or next to / around a message. */
  @Get(':id/messages')
  public async getMessages(
    @Param('id') id: string,
    @Query() query: GetMessagesDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<MessagePage> {
    const { ownerId, before, after, around, limit } = query;
    return this._chatroomService.getMessages(id, ownerId, before, after, around, limit, token);
  }

  @Get(':id/gallery')
  public async getGallery(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ChatGallery> {
    return this._chatroomService.getGallery(id, token);
  }
}
