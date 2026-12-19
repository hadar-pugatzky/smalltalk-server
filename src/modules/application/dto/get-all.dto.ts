import { IsOptional, IsString } from 'class-validator';
import { PagingDto } from '../../../shared/dto/paging.dto';

/** `GET application` and `GET application/all`: applications whose title contains `search` (all when absent), paged. */
export class GetAllDto extends PagingDto {
  @IsOptional()
  @IsString()
  public search?: string;
}
