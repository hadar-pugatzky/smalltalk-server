/** A plain JSON object whose other fields the server passes through untouched. */
export type JsonRecord = { [field: string]: unknown };

/* ---- the corpus as the client receives it (GET /api/bootstrap) ---- */

export type CorpusMessage = JsonRecord & { id: string; attach?: JsonRecord };

export type CorpusDay = JsonRecord & { msgs: CorpusMessage[] };

export type GalleryItem = JsonRecord & { id: string; msgId?: string };

export type CorpusChat = JsonRecord & { id: string; days: CorpusDay[]; gallery?: GalleryItem[] };

export type AppSource = JsonRecord & { id: string };

export type Person = JsonRecord & { id: string };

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

/* ---- the corpus as stored in MongoDB ---- */

/** A message whose media lives in `attachments`; `attachId` points at it. */
export type StoredMessage = JsonRecord & { id: string; attachId?: string };

export type StoredDay = JsonRecord & { msgs: StoredMessage[] };

/** A chat without media: message media and the gallery live in `attachments`. */
export type StoredChat = JsonRecord & { id: string; days: StoredDay[]; hasGallery: boolean };

export type StoredApp = AppSource & { isNone?: boolean };

export type CorpusSettings = { key: string; dateRange: DateRange; today: string };
