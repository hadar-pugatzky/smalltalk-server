import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { APPLICATION_MAX_LIMIT } from '../consts/application.consts';

/** `skip` / `limit` query parameters, converted to numbers. */
export class PagingDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  public skip?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(APPLICATION_MAX_LIMIT)
  public limit?: number;
}
