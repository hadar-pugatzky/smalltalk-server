import { ChatLookup, compareMessages, toCorpusChat } from '../../../shared/utils/chat-shape.util';
import {
  avatarColor,
  avatarLetter,
  localIso,
  localTime,
  personDisplayName,
} from '../../../shared/utils/display-labels.util';
import { AppSource, CorpusChat, Person } from '../../../shared/types/client-shapes.types';
import { CorpusDto, CorpusSources, DateRange, JsonRecord } from '../types/corpus.types';
import { APP_ALL, APP_NONE, DEFAULT_RANGE_DAYS, DEFAULT_RANGE_PRESET } from '../consts/corpus.consts';
import { MILLISECONDS_PER_DAY } from '../../../shared/consts/time.consts';
import { Message } from '../../../shared/schemas/message.schema';

function toPerson(id: string, name: string, originalId: string, phone: string): Person {
  return {
    id,
    name: personDisplayName(name, originalId),
    baseName: name,
    original_id: originalId,
    phone,
    letter: avatarLetter(name),
    color: avatarColor(id),
  };
}

/** Every sender and member: the name from `users`, falling back to the name the collector recorded on the message. */
function buildPeople(sources: CorpusSources): Record<string, Person> {
  const people: Record<string, Person> = {};
  sources.messages.forEach((message) => {
    const id = message.from.user_id.toHexString();
    people[id] = toPerson(id, message.from.display_name, message.from.original_id, '');
  });
  sources.users.forEach((user) => {
    const id = user._id.toHexString();
    people[id] = toPerson(id, user.display_name, user.original_id, user.phone_number);
  });
  return people;
}

/** Each room's messages, oldest first. */
function groupMessagesByRoom(messages: Message[]): Map<string, Message[]> {
  const byRoom = new Map<string, Message[]>();
  [...messages].sort(compareMessages).forEach((message) => {
    const roomId = message.to.chat_room_id.toHexString();
    byRoom.set(roomId, [...(byRoom.get(roomId) ?? []), message]);
  });
  return byRoom;
}

/** Newest chat first, chats without messages last. */
function compareChatrooms(first: { latest: number }, second: { latest: number }): number {
  return second.latest - first.latest;
}

/** The chats each user is a member of (`all_users`), by user id, in chat order. */
function chatsByMember(chats: CorpusChat[]): Map<string, CorpusChat[]> {
  const byMember = new Map<string, CorpusChat[]>();
  chats.forEach((chat) =>
    chat.participants.forEach((userId) => byMember.set(userId, [...(byMember.get(userId) ?? []), chat])),
  );
  return byMember;
}

/** One entry of the users column (the client still calls them `subjects`): a user and their visible chats. */
function buildUserEntry(
  person: Person,
  chats: CorpusChat[],
  messagesByRoom: Map<string, Message[]>,
  appOrder: string[],
): { entry: JsonRecord & { id: string }; latest: number } {
  const messages = chats.flatMap((chat) => messagesByRoom.get(chat.id) ?? []);
  const latest = messages.reduce<Message | null>(
    (newest, message) => (!newest || compareMessages(message, newest) > 0 ? message : newest),
    null,
  );
  const entry = {
    ...person,
    subject: true,
    chatIds: chats.map((chat) => chat.id),
    nChats: chats.length,
    nMsgs: messages.length,
    appIds: appOrder.filter((appId) => chats.some((chat) => chat.appId === appId)),
    unread: 0,
    lastIso: latest ? localIso(latest.sent_datetime) : null,
    lastTime: latest ? localTime(latest.sent_datetime) : null,
  };
  return { entry, latest: latest?.sent_datetime.getTime() ?? 0 };
}

/** The last `DEFAULT_RANGE_DAYS` days, today included. */
export function defaultDateRange(todayIso: string): DateRange {
  const from = new Date(Date.parse(todayIso) - (DEFAULT_RANGE_DAYS - 1) * MILLISECONDS_PER_DAY);
  return { from: from.toISOString().slice(0, 10), to: todayIso, preset: DEFAULT_RANGE_PRESET };
}

/**
 * Builds the `/api/v1/bootstrap` payload (the shape the client still loads at startup) from the collector's
 * collections. `sources` must already be limited to what the user may see. Notifications, translators and zones come
 * from other services, so they are empty here.
 */
export function assembleCorpus(sources: CorpusSources): CorpusDto {
  const people = buildPeople(sources);
  const messagesByRoom = groupMessagesByRoom(sources.messages);
  const lookup: ChatLookup = {
    messagesByRoom,
    messageById: new Map(sources.messages.map((message) => [message._id.toHexString(), message])),
    attachmentById: new Map(sources.attachments.map((attachment) => [attachment._id.toHexString(), attachment])),
    people,
    /* a chat belongs to every member: no single owner until messages are read per selected user */
    ownerByChat: new Map(),
    todayIso: sources.todayIso,
  };
  const chats = sources.chatrooms
    .map((chatroom) => ({ chatroom, latest: chatroom.latest_message_datetime?.getTime() ?? 0 }))
    .sort(compareChatrooms)
    .map(({ chatroom }) => toCorpusChat(chatroom, lookup));

  const apps: AppSource[] = sources.applications.map((application) => {
    const id = application._id.toHexString();
    return {
      id,
      name: application.name,
      letter: avatarLetter(application.name),
      color: avatarColor(id),
      chats: chats.filter((chat) => chat.appId === id).length,
    };
  });
  const appOrder = apps.map((app) => app.id);
  const userEntries = [...chatsByMember(chats)]
    .flatMap(([userId, memberChats]) =>
      people[userId] ? [buildUserEntry(people[userId], memberChats, messagesByRoom, appOrder)] : [],
    )
    .sort((first, second) => second.latest - first.latest)
    .map(({ entry }) => entry);
  userEntries.forEach((entry) => (people[entry.id] = { ...people[entry.id], subject: true }));

  return {
    apps: [{ ...APP_ALL, chats: chats.length }, ...apps],
    appNone: APP_NONE,
    people,
    chats,
    subjects: userEntries,
    notifications: [],
    translators: [],
    zones: [],
    dateRange: defaultDateRange(sources.todayIso),
    today: sources.todayIso,
  };
}
