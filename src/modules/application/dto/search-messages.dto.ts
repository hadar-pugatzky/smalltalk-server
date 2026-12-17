import { IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { PagingDto } from './paging.dto';
import { Type } from 'class-transformer';

/** `GET application/search`: messages of `appId` whose content contains `phrase`, paged. */
export class SearchDto extends PagingDto {
  @IsMongoId()
  public applicationId!: string;

  @IsString()
  @IsNotEmpty()
  public phrase!: string;

  @Type(() => Date)
  @IsOptional()
  public fromDatetime?: Date;

  @Type(() => Date)
  @IsOptional()
  public toDatetime?: Date;
}
