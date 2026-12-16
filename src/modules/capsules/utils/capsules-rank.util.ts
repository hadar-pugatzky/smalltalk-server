import { CapsuleDto } from '../types/capsules.types';

/** `_` and whitespace runs become one space; trimmed, lower-case. */
function normalize(text: string): string {
  return String(text || '')
    .replace(/[_\s]+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Name-only match: capsules whose name (or one of its words) starts with the query come first, then names that
 * contain it. An empty query returns every capsule. Order within each group is the stored order.
 */
export function rankCapsules(capsules: CapsuleDto[], query: string): CapsuleDto[] {
  const search = normalize(query);
  if (!search) {
    return capsules.slice();
  }
  const isPrefixMatch = (name: string): boolean =>
    name.startsWith(search) || name.split(' ').some((word) => word.startsWith(search));
  const names = capsules.map((capsule) => normalize(capsule.name));
  const prefixMatches = capsules.filter((_, index) => isPrefixMatch(names[index]));
  const containsMatches = capsules.filter((_, index) => !isPrefixMatch(names[index]) && names[index].includes(search));
  return [...prefixMatches, ...containsMatches];
}
