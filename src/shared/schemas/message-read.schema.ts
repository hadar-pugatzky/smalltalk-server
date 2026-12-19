import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';

/** A read receipt: `appUserEmail` has read `messageId`. Upserted by `POST message/update-reads`. */
@Schema({ versionKey: false })
export class MessageRead {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  public messageId!: Types.ObjectId;

  @Prop({ type: String, required: true })
  public appUserEmail!: string;

  @Prop({ type: String, default: '' })
  public displayName!: string;

  @Prop({ type: Date, required: true })
  public readDatetime!: Date;
}

/** One read receipt per message and user. */
export const MESSAGE_READ_SCHEMA = SchemaFactory.createForClass(MessageRead);
MESSAGE_READ_SCHEMA.index({ messageId: 1, appUserEmail: 1 }, { unique: true });
