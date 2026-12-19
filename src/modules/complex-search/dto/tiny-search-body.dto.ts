import { Type } from 'class-transformer';
import { IsDefined, ValidateNested } from 'class-validator';
import { SearchBodyDto } from './search-body.dto';
import { SearchRowDto } from './search-row.dto';

/** `POST complex-search/tiny-search`: the one row to expand. */
export class TinySearchBodyDto extends SearchBodyDto {
  @IsDefined()
  @ValidateNested()
  @Type(() => SearchRowDto)
  public chatroom!: SearchRowDto;
}
