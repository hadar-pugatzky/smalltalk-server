import { IsMongoId, IsOptional, IsString } from 'class-validator';
import { PagingDto } from '../../../shared/dto/paging.dto';

/** `GET user`: users of one application whose name, handle or nickname contains `search`. */
export class GetUsersDto extends PagingDto {
  @IsMongoId()
  public applicationId!: string;

  @IsOptional()
  @IsString()
  public search?: string;
}
