import { CorpusAttachment, CorpusMessage } from '../types/client-shapes.types';
import {
  ATTACHMENT_LABELS,
  AUDIO_LABEL,
  AVATAR_COLORS,
  DAYS_IN_WEEK,
  DELETED_MESSAGE_LABEL,
  FIRST_STRONG_ISOLATE,
  GENERIC_FILE_LABEL,
  LEFT_TO_RIGHT_ISOLATE,
  NAMED_ATTACHMENT_KINDS,
  POP_DIRECTIONAL_ISOLATE,
  TODAY_LABEL,
  VOICE_MESSAGE_LABEL,
  WEEKDAY_NAMES,
  WEEKDAY_PREFIX,
  YESTERDAY_LABEL,
} from '../consts/display.consts';
import { BYTES_PER_UNIT, FILE_SIZE_UNITS } from '../consts/file-size.consts';
import { DISPLAY_UTC_OFFSET_HOURS, MILLISECONDS_PER_DAY, MILLISECONDS_PER_HOUR } from '../consts/time.consts';

/** `date` moved to the display time zone, so its UTC fields read as local time. */
function toDisplayZone(date: Date): Date {
  return new Date(date.getTime() + DISPLAY_UTC_OFFSET_HOURS * MILLISECONDS_PER_HOUR);
}

/** The local day of `date`, `YYYY-MM-DD`. */
export function localIso(date: Date): string {
  return toDisplayZone(date).toISOString().slice(0, 10);
}

/** The local clock time of `date`, `HH:MM`. */
export function localTime(date: Date): string {
  return toDisplayZone(date).toISOString().slice(11, 16);
}

/**
 * `היום`, `אתמול`, the weekday within the last week, else the date — `dd.mm.yyyy`, or `dd.mm` when `isShort`
 * (the short form also drops the `יום` before weekdays).
 */
export function relativeDay(iso: string, todayIso: string, isShort: boolean = false): string {
  const daysAgo = Math.round((Date.parse(todayIso) - Date.parse(iso)) / MILLISECONDS_PER_DAY);
  if (daysAgo === 0) {
    return TODAY_LABEL;
  }
  if (daysAgo === 1) {
    return YESTERDAY_LABEL;
  }
  if (daysAgo > 1 && daysAgo < DAYS_IN_WEEK) {
    const weekday = WEEKDAY_NAMES[new Date(iso).getUTCDay()];
    return isShort ? weekday : WEEKDAY_PREFIX + weekday;
  }
  const [year, month, day] = iso.split('-');
  return isShort ? `${day}.${month}` : `${day}.${month}.${year}`;
}

/** The chat list's time column: the clock time today, else the short relative day. */
export function chatTimeLabel(date: Date, todayIso: string): string {
  const iso = localIso(date);
  return iso === todayIso ? localTime(date) : relativeDay(iso, todayIso, true);
}

function describeAttachment(attachment: CorpusAttachment): string {
  if (attachment.kind === 'audio') {
    return attachment.voice ? `${VOICE_MESSAGE_LABEL} (${attachment.dur ?? ''})` : AUDIO_LABEL + attachment.name;
  }
  const label = ATTACHMENT_LABELS[attachment.kind];
  if (NAMED_ATTACHMENT_KINDS.includes(attachment.kind)) {
    return label + attachment.name;
  }
  return label || GENERIC_FILE_LABEL;
}

/** Short description of a message for list previews (same wording as the client's `describe`). */
export function describeMessage(message: CorpusMessage): string {
  if (message.deleted) {
    return DELETED_MESSAGE_LABEL;
  }
  if (message.text) {
    return message.text;
  }
  return message.attach ? describeAttachment(message.attach) : '';
}

/** A palette color picked from the id, the same every time. */
export function avatarColor(id: string): string {
  const hash = [...id].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) % 1_000_003, 7);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

/** The first letter of a name (uppercase for Latin). */
export function avatarLetter(name: string): string {
  return [...name.trim()][0]?.toUpperCase() ?? '';
}

/** `⁨<name>⁩ (⁦<handle>⁩)`, the person name format the client shows. */
export function personDisplayName(name: string, handle: string): string {
  return `${FIRST_STRONG_ISOLATE}${name}${POP_DIRECTIONAL_ISOLATE} (${LEFT_TO_RIGHT_ISOLATE}${handle}${POP_DIRECTIONAL_ISOLATE})`;
}

/** `2.4 MB`: the largest unit that gives at least 1, with one decimal when it is not whole. */
export function fileSizeLabel(bytes: number): string {
  const exponent = bytes > 0 ? Math.floor(Math.log(bytes) / Math.log(BYTES_PER_UNIT)) : 0;
  const unitIndex = Math.min(Math.max(exponent, 0), FILE_SIZE_UNITS.length - 1);
  return `${Number((bytes / BYTES_PER_UNIT ** unitIndex).toFixed(1))} ${FILE_SIZE_UNITS[unitIndex]}`;
}
