import { IsMongoId } from 'class-validator';

/** `GET message/last-message`. */
export class LastMessageDto {
  @IsMongoId()
  public chatRoomId!: string;
}
