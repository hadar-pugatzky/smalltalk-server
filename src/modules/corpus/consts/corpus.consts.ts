import { AppSource } from '../types/corpus.types';

/** The default date range: the last 90 days, today included (the client takes this default over later). */
export const DEFAULT_RANGE_DAYS = 90;
export const DEFAULT_RANGE_PRESET = '90d';

/** The "every app" option of the app picker (a UI option, not an application). `chats` is filled in. */
export const APP_ALL: AppSource = { id: 'all', name: 'כל האפליקציות', letter: '∗', color: '#008069', chats: 0 };

/** The "no app chosen yet" option of the app picker. */
export const APP_NONE: AppSource = { id: 'none', name: 'בחר אפליקציה', letter: '–', color: '#8696a0', chats: 0 };

/** The collector stores no colors: avatars get one from this palette, picked by id. */
export const AVATAR_COLORS = [
  '#7d8cff',
  '#9b6cd6',
  '#3fb6c9',
  '#b98a2e',
  '#4a90a4',
  '#c45fb0',
  '#0a8d6e',
  '#6aa84f',
  '#5b8def',
  '#e0a458',
  '#e06b5e',
  '#d9778b',
];

/* ---- relative day labels (same wording as the mock generators) ---- */

export const WEEKDAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const TODAY_LABEL = 'היום';
export const YESTERDAY_LABEL = 'אתמול';
export const WEEKDAY_PREFIX = 'יום ';
export const DAYS_IN_WEEK = 7;

/* ---- chat list preview ---- */

/** Prefix of the preview when the chat's owner sent the last message of a private chat. */
export const OWN_MESSAGE_PREFIX = 'את/ה: ';
export const DELETED_MESSAGE_LABEL = '🚫 הודעה זו נמחקה';
export const VOICE_MESSAGE_LABEL = '🎙️ הודעה קולית';
export const AUDIO_LABEL = '🎙️ ';
export const GENERIC_FILE_LABEL = 'קובץ';
export const ATTACHMENT_LABELS: Record<string, string> = {
  image: '📷 תמונה',
  video: '🎬 וידאו',
  gif: 'GIF',
  pdf: '📄 ',
  doc: '📄 ',
  xls: '📊 ',
  csv: '📊 ',
  ppt: '📽️ ',
  txt: '📝 ',
  zip: '🗜️ ',
  music: '🎵 ',
};
/** Kinds whose preview label is followed by the file name. */
export const NAMED_ATTACHMENT_KINDS = ['pdf', 'doc', 'xls', 'csv', 'ppt', 'txt', 'zip', 'music'];

/* ---- person names: `⁨<name>⁩ (⁦<handle>⁩)` keeps Hebrew names and Latin handles in order ---- */

export const FIRST_STRONG_ISOLATE = '⁨';
export const LEFT_TO_RIGHT_ISOLATE = '⁦';
export const POP_DIRECTIONAL_ISOLATE = '⁩';
