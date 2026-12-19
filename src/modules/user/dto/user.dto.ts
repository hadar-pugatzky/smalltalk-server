/** A user as the API returns it; `id` is an alias of `_id`. */
export type UserDto = {
  _id: string;
  id: string;
  display_name: string;
  username: string;
  original_id: string;
  application: string;
};

/** A user in a list: `nickname` is the last one given, `''` when there is none. */
export type ListedUserDto = UserDto & { nickname: string };

/** `GET user`: the users the caller pinned come first. */
export type PinnableUserDto = ListedUserDto & { isPinned: boolean };
