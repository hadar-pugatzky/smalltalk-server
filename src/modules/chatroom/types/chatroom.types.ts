import { CorpusChat, CorpusDay, CorpusMessage, GalleryItem } from '../../../shared/types/client-shapes.types';
import { Person } from '../../user/types/user.types';

/** A chat as the chat list shows it: everything but its messages and files. */
export type ChatSummary = Omit<CorpusChat, 'days' | 'gallery'>;

export type ChatroomList = { chats: ChatSummary[]; people: Record<string, Person> };

export type ChatroomOne = { chat: ChatSummary; people: Record<string, Person> };

/** One page of a chat's messages, grouped in local days (oldest first). */
export type MessagePage = {
  days: CorpusDay[];
  people: Record<string, Person>;
  hasOlder: boolean;
  hasNewer: boolean;
};

export type ChatGallery = GalleryItem[];

/** Chat summaries keyed by chat id, and the people they mention (search results). */
export type ChatSummaries = { chats: Record<string, ChatSummary>; people: Record<string, Person> };

/** One message as the conversation renders it, with the local day it belongs to. */
export type MessageRecord = { id: string; day: Pick<CorpusDay, 'date' | 'iso'>; message: CorpusMessage };

/** Messages as records, in the order asked for, and the people they mention (senders, reply senders). */
export type MessageRecords = { records: MessageRecord[]; people: Record<string, Person> };
