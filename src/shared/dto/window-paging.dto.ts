import { Type } from 'class-transformer';
import { IsDate, IsOptional } from 'class-validator';
import { PagingDto } from './paging.dto';

/** Paging plus a time window (ISO dates, both ends included; absent = open). */
export class WindowPagingDto extends PagingDto {
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public fromDatetime?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public toDatetime?: Date;
}
