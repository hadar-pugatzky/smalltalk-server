import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

/** `POST nickname/updateNickname`. */
export class UpdateNicknameDto {
  @IsMongoId()
  public nicknameId!: string;

  @IsString()
  @IsNotEmpty()
  public newNickname!: string;
}
