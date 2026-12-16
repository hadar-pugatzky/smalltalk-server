import {
  avatarColor,
  avatarLetter,
  chatTimeLabel,
  describeMessage,
  localIso,
  localTime,
  relativeDay,
} from './display-labels.util';
import {
  CorpusAttachment,
  CorpusChat,
  CorpusDay,
  CorpusMessage,
  CorpusReply,
  GalleryItem,
  Person,
} from '../types/corpus.types';
import { OWN_MESSAGE_PREFIX } from '../consts/corpus.consts';
import { EXTENSION_KINDS, UNKNOWN_EXTENSION_KIND } from '../../../shared/consts/attachment-kinds.consts';
import { Attachment } from '../../../shared/schemas/attachment.schema';
import { ChatRoom } from '../../../shared/schemas/chat-room.schema';
import { Message } from '../../../shared/schemas/message.schema';

/** Everything a chat is built from, indexed once for all chats. */
export type ChatLookup = {
  /** each room's messages, oldest first */
  messagesByRoom: Map<string, Message[]>;
  messageById: Map<string, Message>;
  attachmentById: Map<string, Attachment>;
  people: Record<string, Person>;
  /** the monitored user each chat belongs to, by chatroom id */
  ownerByChat: Map<string, string>;
  todayIso: string;
};

/** Oldest first; `_id` breaks ties so the order is stable. */
export function compareMessages(first: Message, second: Message): number {
  return (
    first.sent_datetime.getTime() - second.sent_datetime.getTime() ||
    first._id.toHexString().localeCompare(second._id.toHexString())
  );
}

export function toCorpusAttachment(attachment: Attachment): CorpusAttachment {
  const { duration, pages, voice } = attachment.metadata ?? {};
  return {
    kind: EXTENSION_KINDS[attachment.file_extension.toLowerCase()] ?? UNKNOWN_EXTENSION_KIND,
    name: attachment.filename,
    size: attachment.size,
    state: attachment.watson_result_filepath ? 'present' : 'requestable',
    ...(typeof duration === 'string' ? { dur: duration } : {}),
    ...(typeof pages === 'number' ? { pages } : {}),
    ...(voice === true ? { voice: true } : {}),
  };
}

/** The client shows one file per message: the first of `attachments`. */
function firstAttachment(message: Message, lookup: ChatLookup): Attachment | undefined {
  const [firstId] = message.attachments ?? [];
  return firstId ? lookup.attachmentById.get(firstId.toHexString()) : undefined;
}

function toReply(message: Message, lookup: ChatLookup): CorpusReply | undefined {
  const parent = message.parent_message ? lookup.messageById.get(message.parent_message.toHexString()) : undefined;
  if (!parent) {
    return undefined;
  }
  const attachment = firstAttachment(parent, lookup);
  return {
    msgId: parent._id.toHexString(),
    sender: parent.from.user_id.toHexString(),
    text: parent.content,
    ...(attachment ? { kind: toCorpusAttachment(attachment).kind, name: attachment.filename } : {}),
  };
}

function toCorpusMessage(message: Message, owner: string | null, lookup: ChatLookup): CorpusMessage {
  const sender = message.from.user_id.toHexString();
  const attachment = firstAttachment(message, lookup);
  const reply = toReply(message, lookup);
  return {
    id: message._id.toHexString(),
    reactions: [],
    sender,
    dir: sender === owner ? 'out' : 'in',
    t: localTime(message.sent_datetime),
    text: message.content,
    ...(message.is_deleted ? { deleted: true as const } : {}),
    ...(message.is_edited ? { edited: true as const } : {}),
    ...(reply ? { reply } : {}),
    ...(attachment ? { attach: toCorpusAttachment(attachment) } : {}),
  };
}

/** Groups messages (oldest first) into local days. */
function toDays(messages: Message[], owner: string | null, lookup: ChatLookup): CorpusDay[] {
  return messages.reduce<CorpusDay[]>((days, message) => {
    const iso = localIso(message.sent_datetime);
    const corpusMessage = toCorpusMessage(message, owner, lookup);
    const lastDay = days[days.length - 1];
    if (lastDay?.iso === iso) {
      lastDay.msgs.push(corpusMessage);
      return days;
    }
    return [...days, { date: relativeDay(iso, lookup.todayIso), iso, msgs: [corpusMessage] }];
  }, []);
}

/** Every file sent in the chat, in message order. */
function toGallery(messages: Message[], lookup: ChatLookup): GalleryItem[] {
  return messages.flatMap((message) =>
    (message.attachments ?? []).flatMap((attachmentId) => {
      const attachment = lookup.attachmentById.get(attachmentId.toHexString());
      return attachment
        ? [
            {
              id: attachment._id.toHexString(),
              msgId: message._id.toHexString(),
              sender: message.from.user_id.toHexString(),
              time: localTime(message.sent_datetime),
              ...toCorpusAttachment(attachment),
            },
          ]
        : [];
    }),
  );
}

/** `דנה: …` in groups, `את/ה: …` for the owner's own last message in a private chat. */
function previewOf(chatroom: ChatRoom, last: CorpusMessage | undefined, lookup: ChatLookup): string {
  if (!last) {
    return '';
  }
  const prefix = chatroom.is_group
    ? `${(lookup.people[last.sender]?.name ?? '').split(' ')[0]}: `
    : last.dir === 'out'
      ? OWN_MESSAGE_PREFIX
      : '';
  return prefix + describeMessage(last);
}

export function toCorpusChat(chatroom: ChatRoom, lookup: ChatLookup): CorpusChat {
  const id = chatroom._id.toHexString();
  const owner = lookup.ownerByChat.get(id) ?? null;
  const messages = lookup.messagesByRoom.get(id) ?? [];
  const days = toDays(messages, owner, lookup);
  const lastMessage = messages[messages.length - 1];
  const lastCorpusMessage = days[days.length - 1]?.msgs.slice(-1)[0];
  return {
    id,
    appId: chatroom.application.toHexString(),
    type: chatroom.is_group ? 'group' : 'dm',
    title: chatroom.display_name,
    color: avatarColor(id),
    letter: avatarLetter(chatroom.display_name),
    participants: (chatroom.all_users ?? []).map((userId) => userId.toHexString()),
    online: [],
    admins: [],
    left: [],
    time: lastMessage ? chatTimeLabel(lastMessage.sent_datetime, lookup.todayIso) : '',
    unread: 0,
    preview: previewOf(chatroom, lastCorpusMessage, lookup),
    owner,
    lastSenderId: lastCorpusMessage?.sender ?? null,
    days,
    gallery: toGallery(messages, lookup),
  };
}
