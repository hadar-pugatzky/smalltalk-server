import { Type } from 'class-transformer';
import { IsDate, IsInt, IsMongoId, IsOptional, Min } from 'class-validator';
import { DEFAULT_PAGE_LIMIT } from '../../../shared/consts/paging.consts';

/** `GET message/first-messages`: the earliest messages of a chatroom in the window (both ends required). */
export class FirstMessagesDto {
  @IsMongoId()
  public chatRoomId!: string;

  @Type(() => Date)
  @IsDate()
  public fromDatetime!: Date;

  @Type(() => Date)
  @IsDate()
  public toDatetime!: Date;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  public limit: number = DEFAULT_PAGE_LIMIT;
}
