import { Transform } from 'class-transformer';
import { IsArray, IsIn, IsMongoId, IsOptional, IsString } from 'class-validator';
import { WindowPagingDto } from '../../../shared/dto/window-paging.dto';
import { parseJsonArray } from '../../../shared/utils/json-array.util';
import type { ChatroomSortBy, SortDirection } from '../types/chatroom.types';

/**
 * `GET chatroom` and `GET chatroom/combined-search`: `userIds` (a JSON array) = rooms with any of these users, `search`
 * = name match, dates = rooms with a message in the window.
 */
export class GetChatroomsDto extends WindowPagingDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => parseJsonArray(value))
  @IsArray()
  @IsMongoId({ each: true })
  public userIds?: string[];

  @IsOptional()
  @IsString()
  public search?: string;

  @IsOptional()
  @IsIn(['latestMessageDateTime', 'displayName'])
  public sortBy: ChatroomSortBy = 'latestMessageDateTime';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  public sortDirection?: SortDirection;
}
