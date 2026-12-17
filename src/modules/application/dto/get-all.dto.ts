import { IsOptional, IsString } from 'class-validator';
import { PagingDto } from './paging.dto';

/** `GET application` and `GET application/all`: applications whose name contains `search` (all when absent), paged. */
export class GetAllDto extends PagingDto {
  @IsOptional()
  @IsString()
  public search?: string;
}
