import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { allowedAppsFilter, isAppAllowed } from '../../shared/auth/utils/allowed-apps.util';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { PagingDto } from '../../shared/dto/paging.dto';
import { AlertRule } from '../../shared/schemas/alert-rule.schema';
import { definedFields } from '../../shared/utils/owned-document.util';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto';
import { EditAlertRuleDto } from './dto/edit-alert-rule.dto';

/**
 * Alert rules. A user sees the ones they created, are an editor of or are alerted by, on permitted applications. The creator
 * and the editors change a rule; only the creator deletes it.
 */
@Injectable()
export class AlertRuleService {
  public constructor(
    @InjectModel(AlertRule.name, TAVOR_CONNECTION) private readonly _alertRuleModel: Model<AlertRule>,
  ) {}

  /** Newest first. `users`: who is alerted, without the signed-in user. */
  public async getAll({ skip, limit }: PagingDto, token: FullVerifiedToken): Promise<AlertRule[]> {
    const { email } = token;
    const rules = await this._alertRuleModel
      .find({
        $and: [
          allowedAppsFilter(token, 'application_id'),
          { $or: [{ created_by: email }, { editor_user_mails: email }, { user_mails: email }] },
        ],
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean<AlertRule[]>()
      .exec();
    return rules.map((rule) => ({
      ...rule,
      users: rule.user_mails.filter((user) => user !== email),
      ...(rule.created_by === email ? { creatorFullName: token.fullName } : {}),
    }));
  }

  public async nameExists(name: string): Promise<boolean> {
    return (await this._alertRuleModel.exists({ name: name.trim() }).exec()) !== null;
  }

  /** The creator is alerted too. */
  public async create(fields: CreateAlertRuleDto, token: FullVerifiedToken): Promise<AlertRule> {
    return this._alertRuleModel.create({
      ...this._toStoredFields(fields, token),
      created_by: token.email,
      user_mails: [...new Set([token.email, ...fields.users])],
    });
  }

  /** Returns the rule as it was, or `null` when there is none. Unlike in the reference, `query` changes too. */
  public async edit(fields: EditAlertRuleDto, token: FullVerifiedToken): Promise<AlertRule | null> {
    const filter = { _id: new Types.ObjectId(fields._id) };
    const rule = await this._find(filter, token);
    if (!rule) {
      return null;
    }
    if (![rule.created_by, ...rule.editor_user_mails].includes(token.email)) {
      throw new UnauthorizedException();
    }
    /* `users` never names the user who sends it, so whether they are alerted stays as it was */
    const ownMail = rule.user_mails.filter((user) => user === token.email);
    const changes = {
      ...this._toStoredFields(fields, token),
      ...definedFields({ is_active: fields.isActive }),
      user_mails: [...new Set([...ownMail, ...fields.users])],
    };
    await this._alertRuleModel.updateOne(filter, { $set: changes }).exec();
    return rule;
  }

  /** Returns the deleted rule, or `null` when there is none. Its notifications stay. */
  public async remove(name: string, token: FullVerifiedToken): Promise<AlertRule | null> {
    const rule = await this._find({ name }, token);
    if (rule && rule.created_by !== token.email) {
      throw new UnauthorizedException();
    }
    if (rule) {
      await this._alertRuleModel.deleteOne({ name }).exec();
    }
    return rule;
  }

  /** On permitted applications only. */
  private async _find(
    filter: { _id: Types.ObjectId } | { name: string },
    token: FullVerifiedToken,
  ): Promise<AlertRule | null> {
    return this._alertRuleModel
      .findOne({ ...filter, ...allowedAppsFilter(token, 'application_id') })
      .lean<AlertRule>()
      .exec();
  }

  private _toStoredFields(
    fields: CreateAlertRuleDto,
    token: FullVerifiedToken,
  ): Pick<AlertRule, 'name' | 'application_id' | 'query' | 'editor_user_mails' | 'is_send_mail'> {
    const application = new Types.ObjectId(fields.chatApp);
    if (!isAppAllowed(token, application)) {
      throw new ForbiddenException();
    }
    return {
      name: fields.name,
      application_id: application,
      query: fields.query,
      editor_user_mails: [...new Set(fields.editors)],
      is_send_mail: fields.isSendMail,
    };
  }
}
