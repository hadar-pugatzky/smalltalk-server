import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import type { ComplexCondition } from '../../modules/complex-search/types/complex-search.types';

/** What a user wants to be alerted on, collection `alert_rules`. The alert service checks new messages against it. */
@Schema({ versionKey: false, collection: 'alert_rules', timestamps: true })
export class AlertRule {
  /** unique: the API deletes rules by name, and notifications carry it */
  @Prop({ type: String, required: true, unique: true })
  public name!: string;

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  public application_id!: Types.ObjectId;

  @Prop({ type: SchemaTypes.Mixed, required: true })
  public query!: ComplexCondition;

  @Prop({ type: String, required: true })
  public created_by!: string;

  /** emails of everyone who is alerted */
  @Prop({ type: [String], required: true })
  public user_mails!: string[];

  /** emails of the users who may change it, besides its creator */
  @Prop({ type: [String], default: [] })
  public editor_user_mails!: string[];

  @Prop({ type: Boolean, default: false })
  public is_send_mail!: boolean;

  /** no endpoint sets it */
  @Prop({ type: Boolean, default: false })
  public is_send_ijump!: boolean;

  /** off: the alert service skips the rule; not in the API reference */
  @Prop({ type: Boolean, default: true })
  public is_active!: boolean;

  public createdAt!: Date;

  public updatedAt!: Date;
}

export const ALERT_RULE_SCHEMA = SchemaFactory.createForClass(AlertRule);
ALERT_RULE_SCHEMA.index({ user_mails: 1 });
