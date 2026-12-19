import { Types } from 'mongoose';

/** `field` inside the window, both ends included; an absent end is open. */
export function windowFilter(
  fromDatetime: Date | undefined,
  toDatetime: Date | undefined,
  field: string = 'sent_datetime',
): Record<string, unknown> {
  if (!fromDatetime && !toDatetime) {
    return {};
  }
  return { [field]: { ...(fromDatetime ? { $gte: fromDatetime } : {}), ...(toDatetime ? { $lte: toDatetime } : {}) } };
}

/** The id as an ObjectId, or `null` when it is not one (it can match nothing). */
export function toObjectId(id: string): Types.ObjectId | null {
  return Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : null;
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Valid ObjectIds among `ids`; the rest are dropped. */
export function toObjectIds(ids: string[]): Types.ObjectId[] {
  return ids.flatMap((id) => toObjectId(id) ?? []);
}

/** Case-insensitive "content contains `text`". */
export function contentFilter(text: string): Record<string, unknown> {
  return { content: { $regex: escapeRegex(text), $options: 'i' } };
}
