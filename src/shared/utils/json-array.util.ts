/** A JSON-array query parameter (`["id1","id2"]`) as an array; anything else stays as sent, for the validator to reject. */
export function parseJsonArray(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}
