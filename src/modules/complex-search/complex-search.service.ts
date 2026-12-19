import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { isAppAllowed } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { ChatRoom } from '../../shared/schemas/chat-room.schema';
import { Message } from '../../shared/schemas/message.schema';
import { User } from '../../shared/schemas/user.schema';
import { contentFilter, toObjectIds, windowFilter } from '../../shared/utils/query-filter.util';
import { toChatroomDto, toUserDto } from '../../shared/utils/wire-shape.util';
import { MessageShapeService } from '../message/message-shape.service';
import { BigSearchDto, BigSearchRowDto, SmallSearchRowDto } from './dto/complex-search.dto';
import { SearchRowDto } from './dto/search-row.dto';
import { MessageFilter, RoomsByContact, SearchScope } from './types/complex-search.types';
import { allOf, complexFilter, contactChips } from './utils/complex-filter.util';

/**
 * Complex search inside one application, read from Watson: big search finds the chatrooms, small and tiny search
 * expand some of them. An application outside the user's scope has no results.
 */
@Injectable()
export class ComplexSearchService {
  public constructor(
    @InjectModel(Message.name, WATSON_CONNECTION) private readonly _messageModel: Model<Message>,
    @InjectModel(ChatRoom.name, WATSON_CONNECTION) private readonly _chatRoomModel: Model<ChatRoom>,
    @InjectModel(User.name, WATSON_CONNECTION) private readonly _userModel: Model<User>,
    private readonly _messageShapeService: MessageShapeService,
  ) {}

  public async bigSearch(scope: SearchScope, token: FullVerifiedToken): Promise<BigSearchDto> {
    const pipeline = await this._bigPipeline(scope, token);
    const data = pipeline ? await this._messageModel.aggregate<BigSearchRowDto>(pipeline).exec() : [];
    return { data, totalCount: data.length };
  }

  /** The rows of a big search, one at a time. */
  public async *bigSearchRows(scope: SearchScope, token: FullVerifiedToken): AsyncGenerator<BigSearchRowDto> {
    const pipeline = await this._bigPipeline(scope, token);
    if (pipeline) {
      yield* this._messageModel.aggregate<BigSearchRowDto>(pipeline).cursor({}) as AsyncIterable<BigSearchRowDto>;
    }
  }

  /** The rows expanded, in the order given; a row without a match (any more) is left out. */
  public async smallSearch(
    scope: SearchScope,
    rows: SearchRowDto[],
    token: FullVerifiedToken,
  ): Promise<SmallSearchRowDto[]> {
    const filter = rows.length ? await this._messageFilter(scope, token) : null;
    if (!filter) {
      return [];
    }
    const application = new Types.ObjectId(scope.application);
    const senderIds = rows.flatMap((row) => row.from ?? []);
    const [rooms, users] = await Promise.all([
      this._chatRoomModel
        .find({ application, original_id: { $in: rows.map((row) => row.to) } })
        .lean<ChatRoom[]>()
        .exec(),
      senderIds.length
        ? this._userModel
            .find({ application, original_id: { $in: senderIds } })
            .lean<User[]>()
            .exec()
        : Promise.resolve([] as User[]),
    ]);
    /* the newest match of each sender in each room, newest first */
    const groups = await this._messageModel
      .aggregate<{ message: Message }>([
        { $match: allOf([{ 'to.chat_room_id': { $in: rooms.map((room) => room._id) } }, filter]) },
        { $sort: { sent_datetime: -1, _id: -1 } },
        { $group: { _id: { room: '$to.chat_room_id', sender: '$from.original_id' }, message: { $first: '$$ROOT' } } },
        { $sort: { 'message.sent_datetime': -1, 'message._id': -1 } },
      ])
      .exec();
    const newest = groups.map((group) => group.message);
    const matches = rows.flatMap((row) => {
      const room = rooms.find((candidate) => candidate.original_id === row.to);
      const message = newest.find(
        (candidate) =>
          room?._id.equals(candidate.to.chat_room_id) && (!row.from || candidate.from.original_id === row.from),
      );
      const user = row.from ? users.find((candidate) => candidate.original_id === row.from) : undefined;
      return room && message ? [{ room, message, user }] : [];
    });
    const messageDtos = await this._messageShapeService.toDtos(
      matches.map((match) => match.message),
      token,
    );
    return matches.map(({ room, user }, index) => ({
      to: toChatroomDto(room),
      lastConfirmedMessage: messageDtos[index],
      ...(user ? { from: toUserDto(user) } : {}),
    }));
  }

  /** One row per chatroom, newest match first; per sender too when the query asks for messages a contact sent. */
  private async _bigPipeline(scope: SearchScope, token: FullVerifiedToken): Promise<PipelineStage[] | null> {
    const filter = await this._messageFilter(scope, token);
    if (!filter) {
      return null;
    }
    const isBySender =
      scope.query.oneWay && contactChips(scope.query.recursiveQuery).some((chip) => chip.operator === 'optional');
    return [
      { $match: filter },
      {
        $group: {
          _id: { room: '$to.chat_room_id', ...(isBySender ? { from: '$from.original_id' } : {}) },
          confirmedMessageCount: { $sum: 1 },
          latest: { $max: '$sent_datetime' },
        },
      },
      {
        $lookup: { from: this._chatRoomModel.collection.name, localField: '_id.room', foreignField: '_id', as: 'room' },
      },
      { $unwind: '$room' },
      { $sort: { latest: -1, '_id.room': 1, '_id.from': 1 } },
      {
        $project: {
          _id: 0,
          to: '$room.original_id',
          ...(isBySender ? { from: '$_id.from' } : {}),
          confirmedMessageCount: 1,
        },
      },
    ];
  }

  /** `null` when the application is outside the user's scope. */
  private async _messageFilter(scope: SearchScope, token: FullVerifiedToken): Promise<MessageFilter | null> {
    const application = new Types.ObjectId(scope.application);
    if (!isAppAllowed(token, application)) {
      return null;
    }
    const [from, to] = scope.dateRange;
    const searchValue = scope.searchValue?.trim();
    return allOf([
      { application },
      windowFilter(new Date(from), new Date(to)),
      searchValue ? contentFilter(searchValue) : {},
      complexFilter(scope.query, await this._roomsByContact(scope, application)),
    ]);
  }

  /** Only a two-way query needs the contacts' chatrooms. */
  private async _roomsByContact(scope: SearchScope, application: Types.ObjectId): Promise<RoomsByContact> {
    const contactIds = [...new Set(contactChips(scope.query.recursiveQuery).map((chip) => chip.id))];
    if (scope.query.oneWay || !contactIds.length) {
      return new Map();
    }
    const rooms = await this._chatRoomModel
      .find({ application, all_users: { $in: toObjectIds(contactIds) } }, { all_users: 1 })
      .lean<Pick<ChatRoom, '_id' | 'all_users'>[]>()
      .exec();
    return new Map(
      contactIds.map((contactId) => [
        contactId,
        rooms.filter((room) => room.all_users.some((id) => id.toHexString() === contactId)).map((room) => room._id),
      ]),
    );
  }
}
