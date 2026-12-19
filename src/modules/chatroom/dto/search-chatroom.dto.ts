import { Type } from 'class-transformer';
import { IsDate, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** `GET chatroom/search`: messages of one room in the window whose content contains `phrase`. */
export class SearchChatroomDto {
  @IsMongoId()
  public chatRoomId!: string;

  @IsString()
  @IsNotEmpty()
  public phrase!: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public fromDatetime?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public toDatetime?: Date;
}
