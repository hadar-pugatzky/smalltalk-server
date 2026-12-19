import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter, isAppAllowed } from '../../shared/auth/utils/allowed-apps.util';
import { WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { User } from '../../shared/schemas/user.schema';
import { toObjectId } from '../../shared/utils/query-filter.util';
import { toUserDto } from '../../shared/utils/wire-shape.util';
import { NicknameService } from '../nickname/nickname.service';
import { PinnedService } from '../pinned/pinned.service';
import { escapeRegex, toObjectIds } from '../search/utils/search-filter.util';
import { ListedUserDto, PinnableUserDto, UserDto } from './dto/user.dto';

/** Users of the applications, read from Watson, with the team's nicknames and the caller's pins. */
@Injectable()
export class UserService {
  public constructor(
    @InjectModel(User.name, WATSON_CONNECTION) private readonly _userModel: Model<User>,
    private readonly _nicknameService: NicknameService,
    private readonly _pinnedService: PinnedService,
  ) {}

  /** Pinned users first, then by name; `[]` when the application is not permitted. */
  public async getAll(
    applicationId: string,
    search: string | undefined,
    skip: number,
    limit: number,
    token: FullVerifiedToken,
  ): Promise<PinnableUserDto[]> {
    const application = toObjectId(applicationId);
    if (!application || !isAppAllowed(token, application)) {
      return [];
    }
    const text = search?.trim();
    const pattern = { $regex: escapeRegex(text ?? ''), $options: 'i' };
    const [pinnedIds, nicknamedIds] = await Promise.all([
      this._pinnedService.pinnedIds('contact', token),
      text ? this._nicknameService.contactIdsMatching(text) : [],
    ]);
    const users = await this._userModel
      .aggregate<User & { isPinned: boolean }>([
        {
          $match: {
            application,
            ...(text
              ? { $or: [{ display_name: pattern }, { username: pattern }, { _id: { $in: nicknamedIds } }] }
              : {}),
          },
        },
        { $addFields: { isPinned: { $in: ['$_id', toObjectIds([...pinnedIds])] } } },
        { $sort: { isPinned: -1, display_name: 1, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();
    const listed = await this._withNicknames(users);
    return listed.map((user, index) => ({ ...user, isPinned: users[index].isPinned }));
  }

  /** `null` when the user is missing or outside the caller's scope. */
  public async getOne(id: string, token: FullVerifiedToken): Promise<UserDto | null> {
    const [user] = await this._visibleUsers([id], token);
    return user ? toUserDto(user) : null;
  }

  /** In the order asked for; ids outside the caller's scope are left out. */
  public async getByIds(ids: string[], token: FullVerifiedToken): Promise<ListedUserDto[]> {
    const users = await this._visibleUsers(ids, token);
    const userById = new Map(users.map((user) => [user._id.toHexString(), user]));
    const uniqueIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    return this._withNicknames(uniqueIds.flatMap((id) => userById.get(id) ?? []));
  }

  private async _visibleUsers(ids: string[], token: FullVerifiedToken): Promise<User[]> {
    return this._userModel
      .find({ _id: { $in: toObjectIds(ids) }, ...allowedAppsFilter(token) })
      .lean<User[]>()
      .exec();
  }

  private async _withNicknames(users: User[]): Promise<ListedUserDto[]> {
    const nicknames = await this._nicknameService.latestByContact(users.map((user) => user._id));
    return users.map((user) => ({ ...toUserDto(user), nickname: nicknames.get(user._id.toHexString()) ?? '' }));
  }
}
