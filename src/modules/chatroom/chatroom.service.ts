import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { User } from '../../shared/schemas/user.schema';
import { toObjectId, windowFilter } from '../../shared/utils/query-filter.util';
import { toChatroomDto, toUserDto } from '../../shared/utils/wire-shape.util';
import { MessageShapeService } from '../message/message-shape.service';
import { contentFilter, escapeRegex, toObjectIds } from '../search/utils/search-filter.util';
import { DEFAULT_SORT_DIRECTIONS, SORT_FIELDS } from './consts/chatroom.consts';
import { ChatroomDto, ChatroomSearchDto, CombinedSearchDto, UserMessagesDto } from './dto/chatroom.dto';
import { ChatroomSortBy, SortDirection } from './types/chatroom.types';

type Filter = Record<string, unknown>;

/** Chatrooms and searches across them, read from Watson. Every query starts from the user's allowed apps. */
@Injectable()
export class ChatroomService {
  public constructor(
    @InjectModel(ChatRoom.name, WATSON_CONNECTION) private readonly _chatRoomModel: Model<ChatRoom>,
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
    @InjectModel(User.name, WATSON_CONNECTION) private readonly _userModel: Model<User>,
    private readonly _messageShapeService: MessageShapeService,
  ) {}

  public async getAll(
    userIds: string[] | undefined,
    search: string | undefined,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    skip: number,
    limit: number,
    sortBy: ChatroomSortBy,
    sortDirection: SortDirection | undefined,
    token: FullVerifiedToken,
  ): Promise<ChatroomDto[]> {
    const filter = await this._roomFilter(userIds, search, fromDatetime, toDatetime, token);
    return this._findRooms(filter, skip, limit, sortBy, sortDirection);
  }

  /** `null` when the room is missing or the user may not see it. */
  public async getOne(id: string, token: FullVerifiedToken): Promise<ChatroomDto | null> {
    const roomId = toObjectId(id);
    const room = roomId
      ? await this._chatRoomModel
          .findOne({ _id: roomId, ...allowedAppsFilter(token) })
          .lean<ChatRoom>()
          .exec()
      : null;
    return room ? toChatroomDto(room) : null;
  }

  /** The room's messages in the window whose content contains the phrase, newest first. */
  public async search(
    chatRoomId: string,
    phrase: string,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    token: FullVerifiedToken,
  ): Promise<ChatroomSearchDto> {
    const messages = await this._messageModel
      .find({
        'to.chat_room_id': toObjectId(chatRoomId),
        ...allowedAppsFilter(token),
        ...contentFilter(phrase.trim()),
        ...windowFilter(fromDatetime, toDatetime),
      })
      .sort({ sent_datetime: -1, _id: -1 })
      .lean<Message[]>()
      .exec();
    return { count: messages.length, data: await this._messageShapeService.toDtos(messages, token) };
  }

  /**
   * Rooms and users whose name matches, and messages whose content or sender name does. `count` is the total of each
   * kind; `skip` / `limit` page each kind on its own. Without `search` there are only rooms.
   */
  public async combinedSearch(
    userIds: string[] | undefined,
    search: string | undefined,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    skip: number,
    limit: number,
    sortBy: ChatroomSortBy,
    sortDirection: SortDirection | undefined,
    token: FullVerifiedToken,
  ): Promise<CombinedSearchDto> {
    const text = search?.trim();
    const roomFilter = await this._roomFilter(userIds, text, fromDatetime, toDatetime, token);
    const [rooms, roomCount] = await Promise.all([
      this._findRooms(roomFilter, skip, limit, sortBy, sortDirection),
      this._chatRoomModel.countDocuments(roomFilter).exec(),
    ]);
    const roomItems = rooms.map((room) => ({ type: 'chatroom' as const, data: room }));
    if (!text) {
      return { count: { chatrooms: roomCount, users: 0, messages: 0 }, data: roomItems };
    }
    const pattern = { $regex: escapeRegex(text), $options: 'i' };
    const userFilter: Filter = {
      ...allowedAppsFilter(token),
      ...(userIds?.length ? { _id: { $in: toObjectIds(userIds) } } : {}),
      $or: [{ display_name: pattern }, { username: pattern }],
    };
    const messageFilter: Filter = {
      ...allowedAppsFilter(token),
      ...(await this._roomsOfUsersFilter(userIds, token)),
      ...windowFilter(fromDatetime, toDatetime),
      $or: [contentFilter(text), { 'from.display_name': pattern }],
    };
    const [users, userCount, messages, messageCount] = await Promise.all([
      this._userModel.find(userFilter).sort({ display_name: 1, _id: 1 }).skip(skip).limit(limit).lean<User[]>().exec(),
      this._userModel.countDocuments(userFilter).exec(),
      this._findMessages(messageFilter, skip, limit),
      this._messageModel.countDocuments(messageFilter).exec(),
    ]);
    const contentPattern = new RegExp(escapeRegex(text), 'i');
    const messageDtos = await this._messageShapeService.toDtos(messages, token);
    return {
      count: { chatrooms: roomCount, users: userCount, messages: messageCount },
      data: [
        ...roomItems,
        ...users.map((user) => ({ type: 'user' as const, data: toUserDto(user) })),
        ...messageDtos.map((message) => ({
          type: contentPattern.test(message.content) ? ('message' as const) : ('sender_message' as const),
          data: message,
        })),
      ],
    };
  }

  /** Messages `userId` sent in the window, newest first; with `userIds`, only in rooms with any of those users. */
  public async combinedSearchByUser(
    userId: string,
    userIds: string[] | undefined,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    skip: number,
    limit: number,
    token: FullVerifiedToken,
  ): Promise<UserMessagesDto> {
    const filter = {
      'from.user_id': toObjectId(userId),
      ...allowedAppsFilter(token),
      ...(await this._roomsOfUsersFilter(userIds, token)),
      ...windowFilter(fromDatetime, toDatetime),
    };
    const [messages, count] = await Promise.all([
      this._findMessages(filter, skip, limit),
      this._messageModel.countDocuments(filter).exec(),
    ]);
    return { count: { messages: count }, data: await this._messageShapeService.toDtos(messages, token) };
  }

  /** Permitted rooms with any of `userIds`, whose name contains `search`, with a message in the window. */
  private async _roomFilter(
    userIds: string[] | undefined,
    search: string | undefined,
    fromDatetime: Date | undefined,
    toDatetime: Date | undefined,
    token: FullVerifiedToken,
  ): Promise<Filter> {
    const text = search?.trim();
    const activeRoomIds =
      fromDatetime || toDatetime
        ? await this._messageModel
            .distinct('to.chat_room_id', { ...allowedAppsFilter(token), ...windowFilter(fromDatetime, toDatetime) })
            .exec()
        : null;
    return {
      ...allowedAppsFilter(token),
      ...(userIds?.length ? { all_users: { $in: toObjectIds(userIds) } } : {}),
      ...(text ? { display_name: { $regex: escapeRegex(text), $options: 'i' } } : {}),
      ...(activeRoomIds ? { _id: { $in: activeRoomIds } } : {}),
    };
  }

  /** Limits messages to the rooms that have any of `userIds`; no limit without them. */
  private async _roomsOfUsersFilter(userIds: string[] | undefined, token: FullVerifiedToken): Promise<Filter> {
    if (!userIds?.length) {
      return {};
    }
    const roomIds = await this._chatRoomModel
      .distinct('_id', { ...allowedAppsFilter(token), all_users: { $in: toObjectIds(userIds) } })
      .exec();
    return { 'to.chat_room_id': { $in: roomIds } };
  }

  private async _findRooms(
    filter: Filter,
    skip: number,
    limit: number,
    sortBy: ChatroomSortBy,
    sortDirection: SortDirection | undefined,
  ): Promise<ChatroomDto[]> {
    const rooms = await this._chatRoomModel
      .find(filter)
      .sort({ [SORT_FIELDS[sortBy]]: sortDirection ?? DEFAULT_SORT_DIRECTIONS[sortBy], _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean<ChatRoom[]>()
      .exec();
    return rooms.map(toChatroomDto);
  }

  private async _findMessages(filter: Filter, skip: number, limit: number): Promise<Message[]> {
    return this._messageModel
      .find(filter)
      .sort({ sent_datetime: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean<Message[]>()
      .exec();
  }
}
