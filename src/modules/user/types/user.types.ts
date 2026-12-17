/** A person as the client shows them: a member or sender, named from `users` or from the message's `from`. */
export type Person = {
  id: string;
  name: string;
  baseName: string;
  /** the user's id on the source platform, shown next to the name */
  original_id: string;
  phone: string;
  letter: string;
  color: string;
  subject?: true;
};

/** One row of the users column (the client calls them subjects): a user and their visible chats in the range. */
export type UserEntry = Person & {
  subject: true;
  chatIds: string[];
  nChats: number;
  nMsgs: number;
  appIds: string[];
  unread: number;
  /** local day (`YYYY-MM-DD`) and time (`HH:MM`) of their newest message in the range */
  lastIso: string | null;
  lastTime: string | null;
};

/** Message count and newest message time of one chat room, in the range. */
export type RoomActivity = { roomId: string; count: number; latest: Date };
