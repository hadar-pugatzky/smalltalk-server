import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Nickname } from '../../shared/schemas/nickname.schema';
import { User } from '../../shared/schemas/user.schema';
import { StoredDocument } from '../../shared/types/owned-document.types';
import { toObjectId } from '../../shared/utils/query-filter.util';
import { escapeRegex } from '../search/utils/search-filter.util';
import { CONTACT_NOT_FOUND, NICKNAME_NOT_FOUND } from './consts/nickname.consts';
import { AliasDto } from './dto/nickname.dto';

function toAliasDto(nickname: StoredDocument<Nickname>): AliasDto {
  return {
    _id: nickname._id.toHexString(),
    contact_id: nickname.contact_id.toHexString(),
    nickname: nickname.nickname,
    creation_user: nickname.creation_user,
    last_updated: nickname.last_updated,
    creation_date: nickname.creation_date,
    is_deleted: nickname.is_deleted,
  };
}

/**
 * Nicknames of contacts. Everyone who may see the contact sees them; only their creator changes or deletes one (the API
 * reference does not say, so this is the careful reading).
 */
@Injectable()
export class NicknameService {
  public constructor(
    @InjectModel(Nickname.name, TAVOR_CONNECTION) private readonly _nicknameModel: Model<Nickname>,
    @InjectModel(User.name, WATSON_CONNECTION) private readonly _userModel: Model<User>,
  ) {}

  /** The contact's nicknames, last changed first; `[]` when the user may not see the contact. */
  public async getByContact(contactId: string, token: FullVerifiedToken): Promise<AliasDto[]> {
    const visibleId = await this._visibleContactId(contactId, token);
    if (!visibleId) {
      return [];
    }
    const nicknames = await this._nicknameModel
      .find({ contact_id: visibleId, is_deleted: false })
      .sort({ last_updated: -1, _id: -1 })
      .lean<StoredDocument<Nickname>[]>()
      .exec();
    return nicknames.map(toAliasDto);
  }

  /** The last nickname given to each contact, by contact id; contacts without one are left out. */
  public async latestByContact(contactIds: Types.ObjectId[]): Promise<Map<string, string>> {
    const nicknames = await this._nicknameModel
      .find({ contact_id: { $in: contactIds }, is_deleted: false })
      .sort({ last_updated: 1, _id: 1 })
      .lean<Nickname[]>()
      .exec();
    /* oldest first: a later one replaces it in the map */
    return new Map(nicknames.map((nickname) => [nickname.contact_id.toHexString(), nickname.nickname]));
  }

  /** Contacts with a nickname that contains `text`. Not limited to a scope: the caller must limit the contacts. */
  public async contactIdsMatching(text: string): Promise<Types.ObjectId[]> {
    const nicknames = await this._nicknameModel
      .find({ nickname: { $regex: escapeRegex(text), $options: 'i' }, is_deleted: false }, { contact_id: 1 })
      .lean<Nickname[]>()
      .exec();
    return nicknames.map((nickname) => nickname.contact_id);
  }

  public async create(nickname: string, contactId: string, token: FullVerifiedToken): Promise<AliasDto> {
    const visibleId = await this._visibleContactId(contactId, token);
    if (!visibleId) {
      throw new NotFoundException(CONTACT_NOT_FOUND);
    }
    const now = new Date();
    const created = await this._nicknameModel.create({
      contact_id: visibleId,
      nickname,
      creation_user: token.email,
      last_updated: now,
      creation_date: now,
      is_deleted: false,
    });
    return toAliasDto(created.toObject<StoredDocument<Nickname>>());
  }

  public async update(nicknameId: string, newNickname: string, token: FullVerifiedToken): Promise<AliasDto> {
    return this._changeOwn(nicknameId, { nickname: newNickname }, token);
  }

  public async remove(nicknameId: string, token: FullVerifiedToken): Promise<AliasDto> {
    return this._changeOwn(nicknameId, { is_deleted: true }, token);
  }

  private async _changeOwn(
    nicknameId: string,
    changes: Partial<Nickname>,
    token: FullVerifiedToken,
  ): Promise<AliasDto> {
    const updated = await this._nicknameModel
      .findOneAndUpdate(
        { _id: new Types.ObjectId(nicknameId), creation_user: token.email, is_deleted: false },
        { $set: { ...changes, last_updated: new Date() } },
        { returnDocument: 'after' },
      )
      .lean<StoredDocument<Nickname>>()
      .exec();
    if (!updated) {
      throw new NotFoundException(NICKNAME_NOT_FOUND);
    }
    return toAliasDto(updated);
  }

  private async _visibleContactId(contactId: string, token: FullVerifiedToken): Promise<Types.ObjectId | null> {
    const id = toObjectId(contactId);
    const contact = id
      ? await this._userModel
          .findOne({ _id: id, ...allowedAppsFilter(token) }, { _id: 1 })
          .lean<User>()
          .exec()
      : null;
    return contact?._id ?? null;
  }
}
