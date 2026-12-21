import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { PagingDto } from '../../shared/dto/paging.dto';
import { AlertNotification } from '../../shared/schemas/alert-notification.schema';
import { Alert } from '../../shared/schemas/alert.schema';
import { createOwn, removeOwn, updateOwn } from '../../shared/utils/owned-document.util';
import { toObjectId } from '../../shared/utils/query-filter.util';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';
import { AlertDto } from './dto/alert.dto';

/** The user's alerts, in our `smalltalk` database. Owner only. */
@Injectable()
export class AlertService {
  public constructor(
    @InjectModel(Alert.name, TAVOR_CONNECTION) private readonly _alertModel: Model<Alert>,
    @InjectModel(AlertNotification.name, TAVOR_CONNECTION)
    private readonly _notificationModel: Model<AlertNotification>,
  ) {}

  /** The notifications, newest first. */
  public async getAll({ skip, limit }: PagingDto, token: FullVerifiedToken): Promise<AlertNotification[]> {
    return this._notificationModel
      .find({ users: token.email })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean<AlertNotification[]>()
      .exec();
  }

  public async getNotReadenCount(token: FullVerifiedToken): Promise<number> {
    return this._notificationModel.countDocuments({ users: token.email, readBy: { $ne: token.email } }).exec();
  }

  /** Returns the notification as it was, or `null` when it is missing or not the user's. */
  public async markReaden(
    alertId: string,
    isReaden: boolean,
    token: FullVerifiedToken,
  ): Promise<AlertNotification | null> {
    return this._notificationModel
      .findOneAndUpdate(
        { _id: toObjectId(alertId), users: token.email },
        { [isReaden ? '$addToSet' : '$pull']: { readBy: token.email } },
        { returnDocument: 'before' },
      )
      .lean<AlertNotification>()
      .exec();
  }

  public async create(fields: CreateAlertDto, token: FullVerifiedToken): Promise<AlertDto> {
    return createOwn(this._alertModel, fields, token);
  }

  public async update(id: string, fields: UpdateAlertDto, token: FullVerifiedToken): Promise<AlertDto> {
    return updateOwn(this._alertModel, id, fields, token);
  }

  public async remove(id: string, token: FullVerifiedToken): Promise<void> {
    return removeOwn(this._alertModel, id, token);
  }
}
