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
