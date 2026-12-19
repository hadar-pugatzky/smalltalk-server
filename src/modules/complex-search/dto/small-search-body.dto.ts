import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';
import { SearchBodyDto } from './search-body.dto';
import { SearchRowDto } from './search-row.dto';

/** `POST complex-search/small-search`: the rows to expand. */
export class SmallSearchBodyDto extends SearchBodyDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SearchRowDto)
  public results!: SearchRowDto[];
}
