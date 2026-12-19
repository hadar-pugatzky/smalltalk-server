import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

/** `POST nickname/createNickname`. */
export class CreateNicknameDto {
  @IsString()
  @IsNotEmpty()
  public nickname!: string;

  @IsMongoId()
  public contactId!: string;
}
