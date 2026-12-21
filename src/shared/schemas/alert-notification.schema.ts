import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/**
 * A message that matched an alert rule, collection `alert_notifications`. The alert service writes it (it reads new
 * messages from Rabbit and checks them against the rules); this server only adds to `readBy`.
 */
@Schema({ versionKey: false, collection: 'alert_notifications', timestamps: true })
export class AlertNotification {
  /** link to the chat, `…/chatroom/<chatroom id>` */
  @Prop({ type: String, required: true })
  public url!: string;

  /** emails of the users it is for */
  @Prop({ type: [String], required: true })
  public users!: string[];

  /** emails of the users who marked it read */
  @Prop({ type: [String], default: [] })
  public readBy!: string[];

  @Prop({ type: String, required: true })
  public alertRuleName!: string;

  public createdAt!: Date;

  public updatedAt!: Date;
}

export const ALERT_NOTIFICATION_SCHEMA = SchemaFactory.createForClass(AlertNotification);
ALERT_NOTIFICATION_SCHEMA.index({ users: 1, createdAt: -1 });
