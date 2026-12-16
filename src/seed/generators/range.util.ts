/** Copy of the client's `range` (core/domain/array.util.ts), used by the generators. */
export function range(start: number, end?: number): number[] {
  const [from, to] = end === undefined ? [0, start] : [start, end];
  return Array.from({ length: Math.max(0, Math.ceil(to - from)) }, (_, offset) => from + offset);
}
