import { Types } from 'mongoose';
import { EXTENSION_KINDS } from '../../../shared/consts/attachment-kinds.consts';
import {
  DISPLAY_UTC_OFFSET_HOURS,
  MILLISECONDS_PER_DAY,
  MILLISECONDS_PER_HOUR,
} from '../../../shared/consts/time.consts';
import { CAPSULE_TOKEN_PREFIX } from '../consts/search.consts';
import { MessageFilter, QueryCondition, QueryNode, SearchDateRange } from '../types/search.types';

/** What a query tree needs from other collections, looked up before the filter is built. */
export type FilterLookups = {
  /** capsule originId → its terms */
  capsuleTerms: Map<string, string[]>;
  /** attachment kind (`image`, `pdf`…) → ids of the messages with such an attachment */
  messageIdsByKind: Map<string, Types.ObjectId[]>;
};

const MATCH_ALL: MessageFilter = {};

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Valid ObjectIds among `ids`; the rest are dropped. */
export function toObjectIds(ids: string[] | undefined | null): Types.ObjectId[] {
  return (ids ?? []).filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
}

export function isMatchAll(filter: MessageFilter): boolean {
  return Object.keys(filter).length === 0;
}

/** AND of filters; match-all parts are dropped. */
export function allOf(filters: MessageFilter[]): MessageFilter {
  const parts = filters.filter((filter) => !isMatchAll(filter));
  if (parts.length === 0) {
    return MATCH_ALL;
  }
  return parts.length === 1 ? parts[0] : { $and: parts };
}

/** OR of filters; any match-all part makes the whole OR match all. */
function anyOf(filters: MessageFilter[]): MessageFilter {
  if (filters.length === 0 || filters.some(isMatchAll)) {
    return MATCH_ALL;
  }
  return filters.length === 1 ? filters[0] : { $or: filters };
}

/** Start of a local day (`YYYY-MM-DD` in the display time zone) as a UTC instant. */
function localDayStart(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`) - DISPLAY_UTC_OFFSET_HOURS * MILLISECONDS_PER_HOUR;
}

/** Messages sent within the range: from the start of `from` up to the end of `to`. */
export function dateRangeFilter(range: SearchDateRange | null | undefined): MessageFilter {
  const sent: Record<string, Date> = {};
  if (range?.from) {
    sent['$gte'] = new Date(localDayStart(range.from));
  }
  if (range?.to) {
    sent['$lt'] = new Date(localDayStart(range.to) + MILLISECONDS_PER_DAY);
  }
  return Object.keys(sent).length ? { sent_datetime: sent } : MATCH_ALL;
}

/** Case-insensitive "content contains `text`". */
export function contentFilter(text: string): MessageFilter {
  return { content: { $regex: escapeRegex(text), $options: 'i' } };
}

/** Case-insensitive "content contains any of `terms`"; match-none when `terms` is empty. */
function contentAnyFilter(terms: string[]): MessageFilter {
  const words = terms.filter(Boolean);
  if (!words.length) {
    return { _id: { $in: [] } };
  }
  return { content: { $regex: words.map(escapeRegex).join('|'), $options: 'i' } };
}

export function isCapsuleToken(word: string): boolean {
  return word.startsWith(CAPSULE_TOKEN_PREFIX);
}

export function capsuleTokenId(word: string): string {
  return word.slice(CAPSULE_TOKEN_PREFIX.length);
}

/** File extensions of an attachment kind, from `EXTENSION_KINDS`. */
export function extensionsOfKind(kind: string): string[] {
  return Object.keys(EXTENSION_KINDS).filter((extension) => EXTENSION_KINDS[extension] === kind);
}

/** Capsule ids and attachment kinds a tree refers to, so the service can look them up first. */
export function treeReferences(node: QueryNode | undefined): { capsuleIds: string[]; kinds: string[] } {
  const capsuleIds = new Set<string>();
  const kinds = new Set<string>();
  const visit = (current: QueryNode): void => {
    if (current.type === 'group') {
      (current.children ?? []).forEach(visit);
      return;
    }
    if (current.field === 'content') {
      (current.words ?? []).filter(isCapsuleToken).forEach((word) => capsuleIds.add(capsuleTokenId(word)));
    }
    if (current.field === 'attachment' && current.operator === 'kindIs' && current.kind) {
      kinds.add(current.kind);
    }
  };
  if (node) {
    visit(node);
  }
  return { capsuleIds: [...capsuleIds], kinds: [...kinds] };
}

/** One word of a content condition: a capsule hits when any of its terms is in the content. */
function wordFilter(word: string, lookups: FilterLookups): MessageFilter {
  return isCapsuleToken(word)
    ? contentAnyFilter(lookups.capsuleTerms.get(capsuleTokenId(word)) ?? [])
    : contentFilter(word);
}

/** "value is one of" / "is not", matching the client's `isOneOf` / `isNot`. */
function membershipFilter(field: string, ids: Types.ObjectId[], operator: string): MessageFilter {
  return operator === 'isNot' ? { [field]: { $nin: ids } } : { [field]: { $in: ids } };
}

/** Same semantics as the client's `evaluateCondition` (query.engine.ts); an empty condition matches all. */
function conditionFilter(condition: QueryCondition, lookups: FilterLookups): MessageFilter {
  switch (condition.field) {
    case 'content': {
      const words = (condition.words ?? []).filter(Boolean);
      if (!words.length) {
        return MATCH_ALL;
      }
      const filters = words.map((word) => wordFilter(word, lookups));
      if (condition.operator === 'all' && !words.some(isCapsuleToken)) {
        return allOf(filters);
      }
      if (condition.operator === 'none') {
        return { $nor: filters };
      }
      return anyOf(filters);
    }
    case 'sender': {
      const values = condition.values ?? [];
      if (!values.length) {
        return MATCH_ALL;
      }
      /* the picker sends user ids; the top bar's `from:` sends a name */
      const ids = toObjectIds(values);
      const names = values.filter((value) => !Types.ObjectId.isValid(value));
      const isHit = anyOf([
        ...(ids.length ? [{ 'from.user_id': { $in: ids } }] : []),
        ...names.map((name) => ({ 'from.display_name': { $regex: escapeRegex(name), $options: 'i' } })),
      ]);
      return condition.operator === 'isNot' ? { $nor: [isHit] } : isHit;
    }
    case 'chat':
      return (condition.values ?? []).length
        ? membershipFilter('to.chat_room_id', toObjectIds(condition.values), condition.operator)
        : MATCH_ALL;
    case 'attachment':
      if (condition.operator === 'hasAny') {
        return { 'attachments.0': { $exists: true } };
      }
      if (condition.operator === 'hasNone') {
        return { 'attachments.0': { $exists: false } };
      }
      if (condition.operator === 'kindIs') {
        return { _id: { $in: lookups.messageIdsByKind.get(condition.kind) ?? [] } };
      }
      return MATCH_ALL;
    case 'date':
      return dateRangeFilter({ from: condition.from || null, to: condition.to || null });
    /* `language` is not in the collector's data yet: it matches all, like the client's mock did */
    default:
      return MATCH_ALL;
  }
}

/** A query tree as a Mongo filter on `messages`. */
export function treeFilter(node: QueryNode | undefined, lookups: FilterLookups): MessageFilter {
  if (!node) {
    return MATCH_ALL;
  }
  if (node.type !== 'group') {
    return conditionFilter(node, lookups);
  }
  const children = (node.children ?? []).map((child) => treeFilter(child, lookups));
  return node.operator === 'OR' ? anyOf(children) : allOf(children);
}
