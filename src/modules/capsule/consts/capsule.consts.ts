/** Fields read from a capsule document (the Mongo `_id` is left out). */
export const CAPSULE_PROJECTION = {
  _id: 0,
  originId: 1,
  name: 1,
  description: 1,
  created_by: 1,
  updatedAt: 1,
  terms: 1,
};
