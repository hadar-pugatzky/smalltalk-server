import { Transform } from 'class-transformer';
import { IsArray, IsMongoId, IsOptional } from 'class-validator';
import { WindowPagingDto } from '../../../shared/dto/window-paging.dto';
import { parseJsonArray } from '../../../shared/utils/json-array.util';

/** `GET chatroom/combined-search/byUser`: `userId`'s messages; with `userIds`, only in rooms with any of those users. */
export class SearchByUserDto extends WindowPagingDto {
  @IsMongoId()
  public userId!: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => parseJsonArray(value))
  @IsArray()
  @IsMongoId({ each: true })
  public userIds?: string[];
}
