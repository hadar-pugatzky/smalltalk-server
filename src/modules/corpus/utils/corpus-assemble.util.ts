import { joinAttachments } from '../../attachments/utils/attachments-split.util';
import { AttachmentDoc } from '../../attachments/types/attachments.types';
import { AppSource, CorpusDto, CorpusSettings, JsonRecord, Person, StoredApp, StoredChat } from '../types/corpus.types';
import { CollectionName } from '../../../shared/consts/collections.consts';

/** The stored collections `assembleCorpus` reads (capsules are served separately). */
export type CorpusCollections = Omit<Record<CollectionName, JsonRecord[]>, 'capsules'>;

function withoutNoneFlag(app: StoredApp): AppSource {
  return Object.fromEntries(Object.entries(app).filter(([field]) => field !== 'isNone')) as AppSource;
}

/** Rebuilds the `/api/bootstrap` payload from the stored collections; `null` when the corpus was never seeded. */
export function assembleCorpus(collections: CorpusCollections): CorpusDto | null {
  const settings = collections.settings[0] as CorpusSettings | undefined;
  const apps = collections.apps as StoredApp[];
  const appNone = apps.find((app) => app.isNone);
  if (!settings || !appNone) {
    return null;
  }
  const people = collections.people as Person[];
  return {
    apps: apps.filter((app) => !app.isNone).map(withoutNoneFlag),
    appNone: withoutNoneFlag(appNone),
    people: Object.fromEntries(people.map((person) => [person.id, person])),
    chats: joinAttachments(collections.chats as StoredChat[], collections.attachments as AttachmentDoc[]),
    subjects: collections.subjects,
    notifications: collections.notifications,
    translators: collections.translators,
    zones: collections.zones,
    dateRange: settings.dateRange,
    today: settings.today,
  };
}
