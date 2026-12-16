/** A capsule as listed: no terms, only how many it has. */
export type BaseCapsule = {
  originId: string;
  name: string;
  description: string;
  created_by: string;
  /** ISO date string */
  updatedAt: string;
  termsAmount?: number;
};

/** A capsule with its terms (an OR-set of words), from `capsule/:id` and `capsule/bulk`. */
export type CapsuleWithTerms = BaseCapsule & { terms: string[] };

/** `capsule/bulk` result: the capsules found, and the requested ids not found. */
export type CapsuleBulkResult = { capsules: CapsuleWithTerms[]; missing: string[] };

export type CapsuleBulkRequest = { ids: string[] };

export type CapsuleSearchParams = { searchQuery?: string; skip?: number; limit?: number };
