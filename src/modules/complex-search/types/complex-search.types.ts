import { Types } from 'mongoose';

export type Logic = 'and' | 'or';

export type SearchWord = { value: string; operator: 'must' | 'mustNot' | 'optional' };

export type WordsCondition = { words: SearchWord[] };

export type TermRecursiveQuery = { logic: Logic; query: (TermRecursiveQuery | WordsCondition)[] };

/** A contact or a chatroom named by the query; `id` is its `_id`, `value` its name. */
export type ContactChip = { id: string; value: string; operator: 'mustNot' | 'optional' };

export type ContactCondition = {
  contactIds: ContactChip[];
  chatRoomIds: ContactChip[];
  condition: TermRecursiveQuery;
};

export type ContactRecursiveQuery = { logic: Logic; query: (ContactRecursiveQuery | ContactCondition)[] };

/** `oneWay`: only messages the contacts sent; otherwise every message of the chatrooms they are in. */
export type ComplexCondition = { oneWay: boolean; recursiveQuery: ContactRecursiveQuery };

/** A Mongo filter on `messages`. */
export type MessageFilter = Record<string, unknown>;

/** The chatrooms of each contact the query names, by contact id. */
export type RoomsByContact = Map<string, Types.ObjectId[]>;

/** What every search body holds, checked. */
export type SearchScope = {
  query: ComplexCondition;
  dateRange: [string, string];
  application: string;
  searchValue?: string;
};

/** One event of a big search's stream. */
export type BigSearchEvent = { type: 'row' | 'progress' | 'done' | 'stopped' | 'error'; data: object };
