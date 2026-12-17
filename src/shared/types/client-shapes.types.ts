/* ---- the display shapes the client renders (chats, messages, people, apps) ---- */

export type CorpusAttachment = {
  kind: string;
  name: string;
  size: string;
  /** `present` once the collector downloaded the file, otherwise `requestable` */
  state: string;
  dur?: string;
  pages?: number;
  voice?: boolean;
};

export type CorpusReply = { msgId: string; sender: string; text: string; kind?: string; name?: string };

export type CorpusMessage = {
  id: string;
  reactions: never[];
  sender: string;
  dir: 'in' | 'out';
  t: string;
  text: string;
  deleted?: true;
  edited?: true;
  reply?: CorpusReply;
  attach?: CorpusAttachment;
};

export type CorpusDay = { date: string; iso: string; msgs: CorpusMessage[] };

export type GalleryItem = CorpusAttachment & { id: string; msgId: string; sender: string; time: string };

export type CorpusChat = {
  id: string;
  appId: string;
  type: 'group' | 'dm';
  title: string;
  color: string;
  letter: string;
  participants: string[];
  online: never[];
  admins: never[];
  left: never[];
  time: string;
  unread: number;
  preview: string;
  owner: string | null;
  lastSenderId: string | null;
  days: CorpusDay[];
  gallery: GalleryItem[];
};

export type AppSource = { id: string; name: string; letter: string; color: string; chats: number };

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
