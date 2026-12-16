import { splitAttachments } from '../modules/attachments/utils/attachments-split.util';
import { CapsuleDto } from '../modules/capsules/types/capsules.types';
import { CorpusDto, CorpusSettings, JsonRecord, StoredApp } from '../modules/corpus/types/corpus.types';
import { CORPUS_SETTINGS_KEY, CollectionName } from '../shared/consts/collections.consts';

/** Turns the generated corpus and capsules into the documents of every collection, in seed order. */
export function buildSeedDocuments(corpus: CorpusDto, capsules: CapsuleDto[]): Record<CollectionName, JsonRecord[]> {
  const { chats, attachments } = splitAttachments(corpus.chats);
  const apps: StoredApp[] = [...corpus.apps, { ...corpus.appNone, isNone: true }];
  const settings: CorpusSettings = { key: CORPUS_SETTINGS_KEY, dateRange: corpus.dateRange, today: corpus.today };
  return {
    apps,
    people: Object.values(corpus.people),
    chats,
    attachments,
    subjects: corpus.subjects,
    notifications: corpus.notifications,
    translators: corpus.translators,
    zones: corpus.zones,
    capsules,
    settings: [settings],
  };
}
