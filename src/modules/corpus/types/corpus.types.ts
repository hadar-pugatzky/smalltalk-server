import { Application } from '../../../shared/schemas/application.schema';
import { Attachment } from '../../../shared/schemas/attachment.schema';
import { ChatRoom } from '../../../shared/schemas/chat-room.schema';
import { Message } from '../../../shared/schemas/message.schema';
import { User } from '../../../shared/schemas/user.schema';

/** A plain JSON object whose other fields the server passes through untouched. */
export type JsonRecord = { [field: string]: unknown };

/* ---- the corpus as the client receives it (GET /api/v1/bootstrap) — a temporary bridge, see CLAUDE.md ---- */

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
  phone: string;
  letter: string;
  color: string;
  subject?: true;
};

export type DateRange = { from: string | null; to: string | null; preset?: string };

export type CorpusDto = {
  apps: AppSource[];
  appNone: AppSource;
  people: Record<string, Person>;
  chats: CorpusChat[];
  subjects: JsonRecord[];
  notifications: JsonRecord[];
  translators: JsonRecord[];
  zones: JsonRecord[];
  dateRange: DateRange;
  today: string;
};

/* ---- what the bridge reads ---- */

/** Everything the bridge needs, already limited to what the user may see. */
export type CorpusSources = {
  applications: Application[];
  users: User[];
  chatrooms: ChatRoom[];
  messages: Message[];
  attachments: Attachment[];
  /** today's local date, `YYYY-MM-DD` */
  todayIso: string;
};
