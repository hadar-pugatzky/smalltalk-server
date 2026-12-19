import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { GetUsersDto } from './dto/get-users.dto';
import { UserIdsDto } from './dto/user-ids.dto';
import { ListedUserDto, PinnableUserDto, UserDto } from './dto/user.dto';
import { UserService } from './user.service';

/** Users of the applications. */
@Controller('user')
export class UserController {
  public constructor(private readonly _userService: UserService) {}

  @Get()
  public async getAll(
    @Query() query: GetUsersDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<PinnableUserDto[]> {
    const { applicationId, search, skip, limit } = query;
    return this._userService.getAll(applicationId, search, skip, limit, token);
  }

  @Post('ids')
  @HttpCode(HttpStatus.OK)
  public async getByIds(
    @Body() body: UserIdsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ListedUserDto[]> {
    const { ids } = body;
    return this._userService.getByIds(ids, token);
  }

  @Get(':id')
  public async getOne(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<UserDto | null> {
    return this._userService.getOne(id, token);
  }
}
