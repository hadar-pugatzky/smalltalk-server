import { IsMongoId, IsOptional } from 'class-validator';

/** `GET chatroom/:id`: with `userId`, that user's own last message shows as theirs in the preview. */
export class GetChatroomDto {
  @IsOptional()
  @IsMongoId()
  public userId?: string;
}
