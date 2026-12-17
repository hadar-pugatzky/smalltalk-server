import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { PeopleBulkDto } from './dto/people-bulk.dto';
import { ScopeDto } from './dto/scope.dto';
import { Person, UserEntry } from './types/user.types';
import { UserService } from './user.service';

/** Users: the users column, and people by id. */
@Controller('user')
export class UserController {
  public constructor(private readonly _userService: UserService) {}

  /** Members of the visible chats that have a message in the range, newest activity first. */
  @Get()
  public async getAll(
    @Query() query: ScopeDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<UserEntry[]> {
    const { appIds, from, to } = query;
    return this._userService.getAll(appIds, from, to, token);
  }

  /** The people with these ids that the user may see, by id. */
  @Post('bulk')
  @HttpCode(HttpStatus.OK)
  public async getBulk(
    @Body() body: PeopleBulkDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<Record<string, Person>> {
    const { ids } = body;
    return this._userService.getPeople(ids, token);
  }
}
