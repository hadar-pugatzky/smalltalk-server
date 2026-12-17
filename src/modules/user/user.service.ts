import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { User } from '../../shared/schemas/user.schema';
import { localIso, localTime } from '../../shared/utils/display-labels.util';
import { dateRangeFilter } from '../search/utils/search-filter.util';
import { Person, RoomActivity, UserEntry } from './types/user.types';
import { appScopeFilter, toPerson, uniqueObjectIds } from './utils/person.util';

type SenderRecord = { _id: Types.ObjectId; display_name: string; original_id: string };

/** The users column and people lookups, read from Watson. Every query starts from the user's allowed apps. */
@Injectable()
export class UserService {
  public constructor(
    @InjectModel(User.name, WATSON_CONNECTION) private readonly _userModel: Model<User>,
    @InjectModel(ChatRoom.name, WATSON_CONNECTION) private readonly _chatRoomModel: Model<ChatRoom>,
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
  ) {}

  /**
   * Every member of a visible chat that has a message in the range, newest activity first, with the chats that make
   * them count.
   */
  public async getAll(
    appIds: string[] | undefined,
    from: string | undefined,
    to: string | undefined,
    token: FullVerifiedToken,
  ): Promise<UserEntry[]> {
    const rooms = await this._chatRoomModel
      .find(appScopeFilter(appIds, token), { _id: 1, application: 1, all_users: 1 })
      .lean<ChatRoom[]>()
      .exec();
    const activity = await this.roomActivity(
      rooms.map((room) => room._id),
      from,
      to,
      token,
    );
    const activeRooms = rooms.filter((room) => activity.has(room._id.toHexString()));
    const memberIds = [...new Set(activeRooms.flatMap((room) => (room.all_users ?? []).map((id) => id.toHexString())))];
    const people = await this.getPeople(memberIds, token);
    return memberIds
      .flatMap((memberId) => {
        const person = people[memberId];
        if (!person) {
          return [];
        }
        const memberRooms = activeRooms.filter((room) =>
          (room.all_users ?? []).some((id) => id.toHexString() === memberId),
        );
        const roomActivity = memberRooms.map((room) => activity.get(room._id.toHexString())!);
        const latest = roomActivity.reduce<Date | null>(
          (newest, entry) => (!newest || entry.latest > newest ? entry.latest : newest),
          null,
        );
        const entry: UserEntry = {
          ...person,
          subject: true,
          chatIds: memberRooms.map((room) => room._id.toHexString()),
          nChats: memberRooms.length,
          nMsgs: roomActivity.reduce((sum, entry) => sum + entry.count, 0),
          appIds: [...new Set(memberRooms.map((room) => room.application.toHexString()))],
          unread: 0,
          lastIso: latest ? localIso(latest) : null,
          lastTime: latest ? localTime(latest) : null,
        };
        return [{ entry, latest: latest?.getTime() ?? 0 }];
      })
      .sort((first, second) => second.latest - first.latest)
      .map(({ entry }) => entry);
  }

  /**
   * The people with these ids: named from `users`, or else from the newest visible message they sent
   * (`from.display_name`). Ids the user may not see (no visible message, not in `users`) are left out.
   */
  public async getPeople(ids: string[], token: FullVerifiedToken): Promise<Record<string, Person>> {
    const objectIds = uniqueObjectIds(ids);
    if (!objectIds.length) {
      return {};
    }
    const [users, senders] = await Promise.all([
      this._userModel
        .find({ _id: { $in: objectIds } })
        .lean<User[]>()
        .exec(),
      this._messageModel
        .aggregate<SenderRecord>([
          { $match: { 'from.user_id': { $in: objectIds }, ...allowedAppsFilter(token) } },
          { $sort: { sent_datetime: -1 } },
          {
            $group: {
              _id: '$from.user_id',
              display_name: { $first: '$from.display_name' },
              original_id: { $first: '$from.original_id' },
            },
          },
        ])
        .exec(),
    ]);
    const fromSenders = Object.fromEntries(
      senders.map((sender) => {
        const id = sender._id.toHexString();
        return [id, toPerson(id, sender.display_name, sender.original_id, '')];
      }),
    );
    const fromUsers = Object.fromEntries(
      users.map((user) => {
        const id = user._id.toHexString();
        return [id, toPerson(id, user.display_name, user.original_id, user.phone_number)];
      }),
    );
    return { ...fromSenders, ...fromUsers };
  }

  /** Message count and newest message per room, in the range, for the rooms that have any. */
  public async roomActivity(
    roomIds: Types.ObjectId[],
    from: string | undefined,
    to: string | undefined,
    token: FullVerifiedToken,
  ): Promise<Map<string, RoomActivity>> {
    if (!roomIds.length) {
      return new Map();
    }
    const groups = await this._messageModel
      .aggregate<{ _id: Types.ObjectId; count: number; latest: Date }>([
        {
          $match: {
            'to.chat_room_id': { $in: roomIds },
            ...allowedAppsFilter(token),
            ...dateRangeFilter({ from: from ?? null, to: to ?? null }),
          },
        },
        { $group: { _id: '$to.chat_room_id', count: { $sum: 1 }, latest: { $max: '$sent_datetime' } } },
      ])
      .exec();
    return new Map(
      groups.map((group) => [
        group._id.toHexString(),
        { roomId: group._id.toHexString(), count: group.count, latest: group.latest },
      ]),
    );
  }
}
