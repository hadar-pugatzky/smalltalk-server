import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppIds, allowedAppsFilter } from '../../shared/auth/utils/allowed-apps.util';
import { TAVOR_CONNECTION, WATSON_CONNECTION } from '../../shared/consts/connections.consts';
import { Application } from '../../shared/schemas/application.schema';
import { Pin } from '../../shared/schemas/pin.schema';
import { User } from '../../shared/schemas/user.schema';
import type { PinKind } from '../../shared/types/pin.types';
import { PinnedApplicationDto } from '../application/dto/application.dto';
import { toObjectId } from '../../shared/utils/query-filter.util';
import { toApplicationDto, toUserDto } from '../../shared/utils/wire-shape.util';
import { PIN_OUT_OF_SCOPE } from './consts/pinned.consts';
import { PinnedUserDto } from './dto/pinned.dto';

/** Each user's pinned applications and contacts. */
@Injectable()
export class PinnedService {
  public constructor(
    @InjectModel(Pin.name, TAVOR_CONNECTION) private readonly _pinModel: Model<Pin>,
    @InjectModel(Application.name, WATSON_CONNECTION) private readonly _applicationModel: Model<Application>,
    @InjectModel(User.name, WATSON_CONNECTION) private readonly _userModel: Model<User>,
  ) {}

  /** Ids of what the user pinned. */
  public async pinnedIds(kind: PinKind, token: FullVerifiedToken): Promise<Set<string>> {
    const pins = await this._pinModel.find({ ownerEmail: token.email, kind }).lean<Pin[]>().exec();
    return new Set(pins.map((pin) => pin.targetId.toHexString()));
  }

  /** 403 when the application is missing or outside the user's scope. */
  public async toggleApp(id: string, token: FullVerifiedToken): Promise<PinnedApplicationDto> {
    const applicationId = toObjectId(id);
    const application = applicationId
      ? await this._applicationModel
          .findOne({ $and: [{ _id: applicationId }, { _id: { $in: allowedAppIds(token) } }] })
          .lean<Application>()
          .exec()
      : null;
    if (!application) {
      throw new ForbiddenException(PIN_OUT_OF_SCOPE);
    }
    return { ...toApplicationDto(application), isPinned: await this._toggle('app', application._id, token) };
  }

  /** 403 when the contact is missing or outside the user's scope. */
  public async toggleContact(id: string, token: FullVerifiedToken): Promise<PinnedUserDto> {
    const contactId = toObjectId(id);
    const contact = contactId
      ? await this._userModel
          .findOne({ _id: contactId, ...allowedAppsFilter(token) })
          .lean<User>()
          .exec()
      : null;
    if (!contact) {
      throw new ForbiddenException(PIN_OUT_OF_SCOPE);
    }
    return { ...toUserDto(contact), isPinned: await this._toggle('contact', contact._id, token) };
  }

  /** Removes the pin, or adds it when there was none; returns the new state. */
  private async _toggle(kind: PinKind, targetId: Types.ObjectId, token: FullVerifiedToken): Promise<boolean> {
    const pin = { ownerEmail: token.email, kind, targetId };
    const { deletedCount } = await this._pinModel.deleteOne(pin).exec();
    if (deletedCount) {
      return false;
    }
    await this._pinModel.updateOne(pin, { $setOnInsert: pin }, { upsert: true }).exec();
    return true;
  }
}
