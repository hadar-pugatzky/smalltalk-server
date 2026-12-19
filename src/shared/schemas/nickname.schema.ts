import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';

/** An alias a user gave a contact, visible to everyone who may see the contact. Collection `nicknames`, ours. */
@Schema({ versionKey: false, collection: 'nicknames' })
export class Nickname {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  public contact_id!: Types.ObjectId;

  @Prop({ type: String, required: true })
  public nickname!: string;

  /** email of who created it */
  @Prop({ type: String, required: true })
  public creation_user!: string;

  @Prop({ type: Date, required: true })
  public last_updated!: Date;

  @Prop({ type: Date, required: true })
  public creation_date!: Date;

  @Prop({ type: Boolean, default: false })
  public is_deleted!: boolean;
}

export const NICKNAME_SCHEMA = SchemaFactory.createForClass(Nickname);
NICKNAME_SCHEMA.index({ contact_id: 1, last_updated: -1 });
