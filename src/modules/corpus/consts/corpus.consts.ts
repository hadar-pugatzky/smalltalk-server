import { AppSource } from '../../../shared/types/client-shapes.types';

/** The default date range: the last 90 days, today included (the client takes this default over later). */
export const DEFAULT_RANGE_DAYS = 90;
export const DEFAULT_RANGE_PRESET = '90d';

/** The "every app" option of the app picker (a UI option, not an application). `chats` is filled in. */
export const APP_ALL: AppSource = { id: 'all', name: 'כל האפליקציות', letter: '∗', color: '#008069', chats: 0 };

/** The "no app chosen yet" option of the app picker. */
export const APP_NONE: AppSource = { id: 'none', name: 'בחר אפליקציה', letter: '–', color: '#8696a0', chats: 0 };
