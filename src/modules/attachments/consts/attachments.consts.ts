/** Media that appears only in a message (not in the chat's gallery) gets the id `att_<message id>`. */
export const MESSAGE_ATTACHMENT_ID_PREFIX = 'att_';

/** Fields a gallery item has on top of the media itself. */
export const GALLERY_ITEM_FIELDS = ['id', 'msgId', 'sender', 'time'] as const;

/** Fields the server adds to every attachment document; removed when media goes back into a chat. */
export const ATTACHMENT_LINK_FIELDS = ['chatId', 'isInGallery'] as const;

/** Fields removed from a message-only attachment document to get the message's media back. */
export const MESSAGE_ONLY_FIELDS = ['id', 'msgId', ...ATTACHMENT_LINK_FIELDS] as const;

/** Fields removed from a gallery attachment document to get the media of the message it belongs to. */
export const GALLERY_TO_MESSAGE_FIELDS = [...GALLERY_ITEM_FIELDS, ...ATTACHMENT_LINK_FIELDS] as const;
