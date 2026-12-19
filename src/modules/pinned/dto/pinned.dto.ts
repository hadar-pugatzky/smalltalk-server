import { UserDto } from '../../user/dto/user.dto';

/** `POST pinned-contact/:id/toggle`: the user with their new state. */
export type PinnedUserDto = UserDto & { isPinned: boolean };
