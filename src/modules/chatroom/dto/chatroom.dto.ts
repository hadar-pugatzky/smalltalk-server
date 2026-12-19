import { MessageDto } from '../../message/dto/message.dto';
import { UserDto } from '../../user/dto/user.dto';

/** A chatroom as the API returns it; `id` is an alias of `_id`. */
export type ChatroomDto = {
  _id: string;
  id: string;
  display_name: string;
  is_group: boolean;
  original_id: string;
  latest_message_datetime: Date | null;
  application: string;
  all_users: string[];
};

/** One combined-search hit; a `sender_message` matched by its sender's name, not by its content. */
export type CombinedSearchItemDto =
  | { type: 'chatroom'; data: ChatroomDto }
  | { type: 'user'; data: UserDto }
  | { type: 'message' | 'sender_message'; data: MessageDto };

export type CombinedSearchDto = {
  count: { chatrooms: number; users: number; messages: number };
  data: CombinedSearchItemDto[];
};

/** `GET chatroom/combined-search/byUser` */
export type UserMessagesDto = { count: { messages: number }; data: MessageDto[] };

/** `GET chatroom/search`: here `count` is a number. */
export type ChatroomSearchDto = { count: number; data: MessageDto[] };
