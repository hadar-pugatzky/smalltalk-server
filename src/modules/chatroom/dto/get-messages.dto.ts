import { Type } from 'class-transformer';
import { IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';
import { MESSAGE_PAGE_MAX_LIMIT } from '../consts/chatroom.consts';

/**
 * `GET chatroom/:id/messages`: one page. No cursor = the newest page; `before` / `after` = the page next to that
 * message; `around` = half a page on each side of it, the message included. `ownerId`'s messages are `dir: 'out'`.
 */
export class GetMessagesDto {
  @IsOptional()
  @IsMongoId()
  public ownerId?: string;

  @IsOptional()
  @IsMongoId()
  public before?: string;

  @IsOptional()
  @IsMongoId()
  public after?: string;

  @IsOptional()
  @IsMongoId()
  public around?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MESSAGE_PAGE_MAX_LIMIT)
  public limit?: number;
}
