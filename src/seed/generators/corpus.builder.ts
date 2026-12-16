import { installBaseCorpus } from './base.corpus';
import { installExtendedCorpus } from './extended.corpus';
import { installQueueFeed } from './queue-feed.corpus';

/**
 * Builds the read-only investigative corpus exactly like the prototype did
 * (extended corpus → base corpus → queue feed) and returns a JSON-safe payload.
 * Object links (chat.app, chat.lastSender) are re-created on the client.
 */
/* built once, on first request */
const memo: { cached: any } = { cached: null };

export function buildCorpus(): any {
  if (memo.cached) {
    return memo.cached;
  }
  const globalScope: any = {};
  installExtendedCorpus(globalScope);
  installBaseCorpus(globalScope);
  installQueueFeed(globalScope);
  const data = globalScope.STData;
  const apps = data.apps;
  const appById: Record<string, any> = {};
  apps.forEach((app: any) => (appById[app.id] = app));
  appById['none'] = data.appById.none;
  memo.cached = {
    apps,
    appNone: appById['none'],
    people: data.P,
    chats: data.chats.map((chat: any) => {
      const { app, lastSender, ...rest } = chat;
      return { ...rest, lastSenderId: lastSender ? lastSender.id : null };
    }),
    subjects: data.subjects,
    notifications: data.notifications,
    translators: data.translators,
    zones: data.zones,
    dateRange: data.dateRange,
    today: globalScope.ST_TODAY,
  };
  return memo.cached;
}
