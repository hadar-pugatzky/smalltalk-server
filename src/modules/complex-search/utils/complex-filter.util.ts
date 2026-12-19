import { contentFilter, toObjectIds } from '../../../shared/utils/query-filter.util';
import {
  ComplexCondition,
  ContactChip,
  ContactCondition,
  ContactRecursiveQuery,
  Logic,
  MessageFilter,
  RoomsByContact,
  TermRecursiveQuery,
  WordsCondition,
} from '../types/complex-search.types';

const MATCH_ALL: MessageFilter = {};

const isMatchAll = (filter: MessageFilter): boolean => Object.keys(filter).length === 0;

/** AND of filters; match-all parts are dropped. */
export function allOf(filters: MessageFilter[]): MessageFilter {
  const parts = filters.filter((filter) => !isMatchAll(filter));
  if (!parts.length) {
    return MATCH_ALL;
  }
  return parts.length === 1 ? parts[0] : { $and: parts };
}

/** OR of filters; none of them, or a match-all one, makes the whole OR match all. */
function anyOf(filters: MessageFilter[]): MessageFilter {
  if (!filters.length || filters.some(isMatchAll)) {
    return MATCH_ALL;
  }
  return filters.length === 1 ? filters[0] : { $or: filters };
}

const combine = (logic: Logic, filters: MessageFilter[]): MessageFilter =>
  logic === 'or' ? anyOf(filters) : allOf(filters);

/**
 * Every `must` word and no `mustNot` word is in the content. `optional` words count only when there is no `must` word:
 * then at least one of them is.
 */
function wordsFilter({ words }: WordsCondition): MessageFilter {
  const filtersOf = (operator: string): MessageFilter[] =>
    words
      .filter((word) => word.operator === operator && word.value.trim())
      .map((word) => contentFilter(word.value.trim()));
  const must = filtersOf('must');
  const mustNot = filtersOf('mustNot');
  return allOf([
    ...must,
    mustNot.length ? { $nor: mustNot } : MATCH_ALL,
    must.length ? MATCH_ALL : anyOf(filtersOf('optional')),
  ]);
}

function termsFilter(node: TermRecursiveQuery | WordsCondition): MessageFilter {
  return 'logic' in node ? combine(node.logic, node.query.map(termsFilter)) : wordsFilter(node);
}

/** `field` is one of the `optional` chips' ids (when there are any) and none of the `mustNot` ones. */
function chipsFilter(field: string, chips: ContactChip[], idsOf: (chips: ContactChip[]) => unknown[]): MessageFilter {
  const optional = chips.filter((chip) => chip.operator === 'optional');
  const mustNot = chips.filter((chip) => chip.operator === 'mustNot');
  return allOf([
    optional.length ? { [field]: { $in: idsOf(optional) } } : MATCH_ALL,
    mustNot.length ? { [field]: { $nin: idsOf(mustNot) } } : MATCH_ALL,
  ]);
}

const chipObjectIds = (chips: ContactChip[]): unknown[] => toObjectIds(chips.map((chip) => chip.id));

/** A complex query as a Mongo filter on `messages`. */
export function complexFilter({ oneWay, recursiveQuery }: ComplexCondition, rooms: RoomsByContact): MessageFilter {
  const contactFilter = ({ contactIds, chatRoomIds, condition }: ContactCondition): MessageFilter =>
    allOf([
      oneWay
        ? chipsFilter('from.user_id', contactIds, chipObjectIds)
        : chipsFilter('to.chat_room_id', contactIds, (chips) => chips.flatMap((chip) => rooms.get(chip.id) ?? [])),
      chipsFilter('to.chat_room_id', chatRoomIds, chipObjectIds),
      termsFilter(condition),
    ]);
  const visit = (node: ContactRecursiveQuery | ContactCondition): MessageFilter =>
    'logic' in node ? combine(node.logic, node.query.map(visit)) : contactFilter(node);
  return visit(recursiveQuery);
}

/** Every contact the query names. */
export function contactChips(node: ContactRecursiveQuery | ContactCondition): ContactChip[] {
  return 'logic' in node ? node.query.flatMap(contactChips) : node.contactIds;
}
