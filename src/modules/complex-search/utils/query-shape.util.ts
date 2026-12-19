import { MAX_QUERY_DEPTH } from '../consts/complex-search.consts';

type PlainObject = Record<string, unknown>;

const isObject = (value: unknown): value is PlainObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isListOf = (value: unknown, isItem: (item: unknown) => boolean): boolean =>
  Array.isArray(value) && value.every(isItem);

const isWord = (value: unknown): boolean =>
  isObject(value) &&
  typeof value.value === 'string' &&
  ['must', 'mustNot', 'optional'].includes(value.operator as string);

const isChip = (value: unknown): boolean =>
  isObject(value) && typeof value.id === 'string' && ['mustNot', 'optional'].includes(value.operator as string);

/** A group `{ logic, query }` whose items are groups like it or leaves. */
function isRecursive(value: unknown, isLeaf: (item: PlainObject) => boolean, depth: number): boolean {
  return (
    depth <= MAX_QUERY_DEPTH &&
    isObject(value) &&
    ['and', 'or'].includes(value.logic as string) &&
    isListOf(
      value.query,
      (item) => isObject(item) && ('logic' in item ? isRecursive(item, isLeaf, depth + 1) : isLeaf(item)),
    )
  );
}

const isWordsCondition = (value: PlainObject): boolean => isListOf(value.words, isWord);

const isContactCondition = (value: PlainObject): boolean =>
  isListOf(value.contactIds, isChip) &&
  isListOf(value.chatRoomIds, isChip) &&
  isRecursive(value.condition, isWordsCondition, 1);

/** Whether a request's `query` has the `ComplexCondition` shape. */
export function isComplexCondition(value: unknown): boolean {
  return (
    isObject(value) && typeof value.oneWay === 'boolean' && isRecursive(value.recursiveQuery, isContactCondition, 1)
  );
}
