import { Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsMongoId, IsOptional, Min } from 'class-validator';
import { DEFAULT_PAGE_LIMIT } from '../../../shared/consts/paging.consts';
import type { NeighborDirection } from '../types/message.types';

/** `GET message/neighbors`: messages next to `messageId`. Here the API spells it `chatroomId`, not `chatRoomId`. */
export class NeighborsDto {
  @IsMongoId()
  public messageId!: string;

  @IsMongoId()
  public chatroomId!: string;

  @IsMongoId()
  public applicationId!: string;

  @IsOptional()
  @IsIn(['before', 'after'])
  public direction: NeighborDirection = 'before';

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public fromDatetime?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public toDatetime?: Date;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  public limit: number = DEFAULT_PAGE_LIMIT;
}
