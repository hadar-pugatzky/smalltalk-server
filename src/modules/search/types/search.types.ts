import { ChatSummaries, MessageRecord } from '../../chatroom/types/chat-record.types';

/**
 * The four searches the client runs. They share one endpoint and differ in scope:
 * - `complexSearch`: the complex-search window's query tree
 * - `generalSearch`: the top bar (free text, parsed by the client into a tree)
 * - `combinedSearchQuery`: the chats-column search, inside one contact's chats (`contactId` required)
 * - `chatSearch`: find in one open chat (`chatId` required)
 */
export type SearchType = 'complexSearch' | 'generalSearch' | 'combinedSearchQuery' | 'chatSearch';

/** Local days (`YYYY-MM-DD`, in the display time zone), both ends included; `null` leaves that end open. */
export type SearchDateRange = { from: string | null; to: string | null };

export type QueryCondition = {
  type: 'cond';
  field: string;
  operator: string;
  words: string[];
  values: string[];
  from: string;
  to: string;
  kind: string;
};

export type QueryGroup = { type: 'group'; operator: 'AND' | 'OR'; children: QueryNode[] };

export type QueryNode = QueryCondition | QueryGroup;

export type SearchRequest = {
  type: SearchType;
  /** free text matched against the message content (when there is no `tree`) */
  text?: string;
  /** a query tree, as the complex-search window builds it */
  tree?: QueryGroup;
  /** applications to search in; absent or `null` means every allowed application */
  appIds?: string[] | null;
  /** `combinedSearchQuery`: the contact whose chats are searched */
  contactId?: string;
  /** `chatSearch`: the chat searched */
  chatId?: string;
  /** complex search: only these chats */
  chatIds?: string[];
  /** complex search: only messages from these senders */
  senderIds?: string[];
  dateRange: SearchDateRange;
  skip?: number;
  limit?: number;
};

/** One matching message, as the conversation renders it, with the local day it belongs to. */
export type SearchHit = { id: string; chatId: string; sentAt: string } & Pick<MessageRecord, 'day' | 'message'>;

/**
 * One page of hits, newest first, and how many match in all, with the chats and people the hits mention (so the client
 * can show a hit without loading its chat).
 */
export type SearchResult = { items: SearchHit[]; total: number } & ChatSummaries;

/** A Mongo filter on the `messages` collection. */
export type MessageFilter = Record<string, unknown>;
