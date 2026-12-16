import { Capsule } from '../../../shared/schemas/capsule.schema';
import { BaseCapsule, CapsuleWithTerms } from '../types/capsule.types';

/** Lowercase, `_` and runs of spaces become one space. */
export function normalizeCapsuleName(text: string | undefined): string {
  return (text ?? '')
    .replace(/[_\s]+/g, ' ')
    .trim()
    .toLowerCase();
}

export function toCapsuleWithTerms(capsule: Capsule): CapsuleWithTerms {
  const terms = capsule.terms ?? [];
  return {
    originId: capsule.originId,
    name: capsule.name,
    description: capsule.description ?? '',
    created_by: capsule.created_by ?? '',
    updatedAt: capsule.updatedAt,
    termsAmount: terms.length,
    terms,
  };
}

export function toBaseCapsule(capsule: Capsule): BaseCapsule {
  return {
    originId: capsule.originId,
    name: capsule.name,
    description: capsule.description ?? '',
    created_by: capsule.created_by ?? '',
    updatedAt: capsule.updatedAt,
    termsAmount: capsule.terms?.length ?? 0,
  };
}

/** Name prefix matches (of the name or one of its words) first, then names that contain the query; stored order within each. */
export function rankCapsules(capsules: Capsule[], searchQuery: string | undefined): Capsule[] {
  const query = normalizeCapsuleName(searchQuery);
  if (!query) {
    return capsules;
  }
  const isPrefix = (name: string): boolean =>
    name.startsWith(query) || name.split(' ').some((word) => word.startsWith(query));
  const prefixMatches = capsules.filter((capsule) => isPrefix(normalizeCapsuleName(capsule.name)));
  const containsMatches = capsules.filter((capsule) => {
    const name = normalizeCapsuleName(capsule.name);
    return !isPrefix(name) && name.includes(query);
  });
  return [...prefixMatches, ...containsMatches];
}
