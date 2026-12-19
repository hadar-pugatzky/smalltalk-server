import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { CreateNicknameDto } from './dto/create-nickname.dto';
import { DeleteNicknameDto } from './dto/delete-nickname.dto';
import { UpdateNicknameDto } from './dto/update-nickname.dto';
import { NicknameService } from './nickname.service';
import { AliasDto } from './dto/nickname.dto';

@Controller('nickname')
export class NicknameController {
  public constructor(private readonly _nicknameService: NicknameService) {}

  /** `:id` is the contact's (user's) id. */
  @Get(':id/nicknames')
  public async getByContact(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AliasDto[]> {
    return this._nicknameService.getByContact(id, token);
  }

  @Post('createNickname')
  public async create(
    @Body() body: CreateNicknameDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AliasDto> {
    const { nickname, contactId } = body;
    return this._nicknameService.create(nickname, contactId, token);
  }

  @Post('updateNickname')
  @HttpCode(HttpStatus.OK)
  public async update(
    @Body() body: UpdateNicknameDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AliasDto> {
    const { nicknameId, newNickname } = body;
    return this._nicknameService.update(nicknameId, newNickname, token);
  }

  @Post('deleteNickname')
  @HttpCode(HttpStatus.OK)
  public async remove(
    @Body() body: DeleteNicknameDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AliasDto> {
    const { nicknameId } = body;
    return this._nicknameService.remove(nicknameId, token);
  }
}
