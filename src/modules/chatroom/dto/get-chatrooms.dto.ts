import { IsMongoId, IsOptional } from 'class-validator';
import { ScopeDto } from '../../user/dto/scope.dto';

/** `GET chatroom`: the visible chats in the scope; with `userId`, only that user's, with their own messages "out". */
export class GetChatroomsDto extends ScopeDto {
  @IsOptional()
  @IsMongoId()
  public userId?: string;
}
