import { ChatroomDto } from '../../chatroom/dto/chatroom.dto';
import { MessageDto } from '../../message/dto/message.dto';
import { UserDto } from '../../user/dto/user.dto';

/** One matching chatroom; `to` / `from` are `original_id`s. `from` is set when the query asks for messages a contact sent. */
export type BigSearchRowDto = { to: string; from?: string; confirmedMessageCount: number };

/** `totalCount` is the number of rows. */
export type BigSearchDto = { data: BigSearchRowDto[]; totalCount: number };

/** A big-search row expanded, with its newest matching message. */
export type SmallSearchRowDto = { to: ChatroomDto; lastConfirmedMessage: MessageDto; from?: UserDto };

export type QueuedSearchDto = { searchId: string; status: 'queued' };
