import { IsMongoId } from 'class-validator';
import { WindowPagingDto } from '../../../shared/dto/window-paging.dto';

/** `GET message`: a chatroom's messages in the window, newest first, paged. */
export class GetMessagesDto extends WindowPagingDto {
  @IsMongoId()
  public chatRoomId!: string;
}
