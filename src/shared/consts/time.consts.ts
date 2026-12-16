/**
 * Offset from UTC of the clock times the UI shows (the mock data's local time, and the client's base time zone).
 * The collector stores real `Date`s; the bridge turns them back into local days and `HH:MM` with this offset.
 */
export const DISPLAY_UTC_OFFSET_HOURS = 3;

export const MILLISECONDS_PER_HOUR = 3_600_000;
export const MILLISECONDS_PER_DAY = 86_400_000;
