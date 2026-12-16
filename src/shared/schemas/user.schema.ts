import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { READ_ONLY_SCHEMA_OPTIONS } from '../consts/schemas.consts';

/** A user in the read-only database. Guessed shape until the real one is known. */
@Schema(READ_ONLY_SCHEMA_OPTIONS)
export class User {
  public _id!: Types.ObjectId;

  @Prop({ type: String })
  public display_name!: string;

  @Prop({ type: String })
  public original_id!: string;

  @Prop({ type: String })
  public phone_number!: string;
}

export const USER_SCHEMA = SchemaFactory.createForClass(User);
