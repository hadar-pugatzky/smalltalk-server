import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';
import { DEFAULT_PAGE_LIMIT } from '../consts/paging.consts';

/** `skip` (default 0) and `limit` (default 100) query parameters, converted to numbers. */
export class PagingDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  public skip: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  public limit: number = DEFAULT_PAGE_LIMIT;
}
