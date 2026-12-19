import { IsMongoId } from 'class-validator';

/** `POST nickname/deleteNickname`. */
export class DeleteNicknameDto {
  @IsMongoId()
  public nicknameId!: string;
}
