import { isDeepStrictEqual } from 'node:util';
import { AttachmentDoc, SplitCorpus } from '../types/attachments.types';
import {
  CorpusChat,
  CorpusMessage,
  GalleryItem,
  JsonRecord,
  StoredChat,
  StoredMessage,
} from '../../corpus/types/corpus.types';
import {
  ATTACHMENT_LINK_FIELDS,
  GALLERY_ITEM_FIELDS,
  GALLERY_TO_MESSAGE_FIELDS,
  MESSAGE_ATTACHMENT_ID_PREFIX,
  MESSAGE_ONLY_FIELDS,
} from '../consts/attachments.consts';

/** Copy of `record` without `fields`. */
function omitFields(record: JsonRecord, fields: readonly string[]): JsonRecord {
  return Object.fromEntries(Object.entries(record).filter(([field]) => !fields.includes(field)));
}

/** Copy of `record` with the `from` key replaced by `to` (same position), holding `value`. */
function renameField(record: JsonRecord, from: string, to: string, value: unknown): JsonRecord {
  return Object.fromEntries(
    Object.entries(record).map(([field, current]) => (field === from ? [to, value] : [field, current])),
  );
}

/** Points a message at its media document, creating a message-only document when the gallery doesn't hold it. */
function splitMessage(
  chatId: string,
  message: CorpusMessage,
  galleryByMessage: Map<string, GalleryItem>,
  attachments: AttachmentDoc[],
): StoredMessage {
  if (!message.attach) {
    return message;
  }
  const galleryItem = galleryByMessage.get(message.id);
  const isSameMedia = !!galleryItem && isDeepStrictEqual(message.attach, omitFields(galleryItem, GALLERY_ITEM_FIELDS));
  if (galleryItem && isSameMedia) {
    return renameField(message, 'attach', 'attachId', galleryItem.id) as StoredMessage;
  }
  const id = MESSAGE_ATTACHMENT_ID_PREFIX + message.id;
  attachments.push({ ...message.attach, id, chatId, msgId: message.id, isInGallery: false });
  return renameField(message, 'attach', 'attachId', id) as StoredMessage;
}

function splitChat(chat: CorpusChat, attachments: AttachmentDoc[]): StoredChat {
  const gallery = chat.gallery ?? [];
  gallery.forEach((item) => attachments.push({ ...item, chatId: chat.id, isInGallery: true }));
  const galleryByMessage = new Map(
    gallery.flatMap((item): [string, GalleryItem][] => (item.msgId ? [[item.msgId, item]] : [])),
  );
  const days = chat.days.map((day) => ({
    ...day,
    msgs: day.msgs.map((message) => splitMessage(chat.id, message, galleryByMessage, attachments)),
  }));
  return { ...omitFields(chat, ['gallery']), id: chat.id, days, hasGallery: 'gallery' in chat };
}

/** Takes every media item out of the chats (message media and gallery) into attachment documents, one per file. */
export function splitAttachments(chats: CorpusChat[]): SplitCorpus {
  const attachments: AttachmentDoc[] = [];
  const stored = chats.map((chat) => splitChat(chat, attachments));
  return { chats: stored, attachments };
}

/** Inverse of `splitAttachments`: puts message media and galleries back into the chats, in seed order. */
export function joinAttachments(chats: StoredChat[], attachments: AttachmentDoc[]): CorpusChat[] {
  const byId = new Map(attachments.map((attachment) => [attachment.id, attachment]));
  const galleries = attachments
    .filter((attachment) => attachment.isInGallery)
    .reduce((byChat, attachment) => {
      byChat.set(attachment.chatId, [...(byChat.get(attachment.chatId) ?? []), attachment]);
      return byChat;
    }, new Map<string, AttachmentDoc[]>());

  const joinMessage = (message: StoredMessage): CorpusMessage => {
    const attachment = message.attachId ? byId.get(message.attachId) : undefined;
    if (!attachment) {
      return message;
    }
    const media = omitFields(attachment, attachment.isInGallery ? GALLERY_TO_MESSAGE_FIELDS : MESSAGE_ONLY_FIELDS);
    return renameField(message, 'attachId', 'attach', media) as CorpusMessage;
  };

  return chats.map(({ hasGallery, ...chat }) => {
    const days = chat.days.map((day) => ({ ...day, msgs: day.msgs.map(joinMessage) }));
    const gallery = (galleries.get(chat.id) ?? []).map(
      (item) => omitFields(item, ATTACHMENT_LINK_FIELDS) as GalleryItem,
    );
    return hasGallery ? { ...chat, days, gallery } : { ...chat, days };
  });
}
