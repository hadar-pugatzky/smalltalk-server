import { Application } from '../../../shared/schemas/application.schema';
import { Attachment } from '../../../shared/schemas/attachment.schema';
import { ChatRoom } from '../../../shared/schemas/chat-room.schema';
import { Message } from '../../../shared/schemas/message.schema';
import { User } from '../../../shared/schemas/user.schema';
import { AppSource, CorpusChat, Person } from '../../../shared/types/client-shapes.types';

/** A plain JSON object whose other fields the server passes through untouched. */
export type JsonRecord = { [field: string]: unknown };

/* ---- the corpus as the client receives it (GET /api/v1/bootstrap) — a temporary bridge, see CLAUDE.md ---- */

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
