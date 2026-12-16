import { JsonRecord, StoredChat } from '../../corpus/types/corpus.types';

/**
 * One media item (pdf, image, video, audio/recording, doc…) in the `attachments` collection.
 * A file sent in a message and shown in the chat's gallery is one document: the message's `attachId` points at it.
 */
export type AttachmentDoc = JsonRecord & {
  id: string;
  chatId: string;
  msgId?: string;
  /** shown in the chat's gallery (media that only appears in a message has `false`) */
  isInGallery: boolean;
};

/** Chats with their media taken out, plus that media as attachment documents. */
export type SplitCorpus = { chats: StoredChat[]; attachments: AttachmentDoc[] };
