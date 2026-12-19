import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { READ_ONLY_SCHEMA_OPTIONS } from '../consts/schemas.consts';

/** A user in the read-only database. Belongs to one application. Shape inferred from the API reference. */
@Schema(READ_ONLY_SCHEMA_OPTIONS)
export class User {
  public _id!: Types.ObjectId;

  @Prop({ type: String })
  public display_name!: string;

  /** handle on the source platform */
  @Prop({ type: String })
  public username!: string;

  @Prop({ type: SchemaTypes.ObjectId })
  public application!: Types.ObjectId;

  @Prop({ type: String })
  public original_id!: string;
}

export const USER_SCHEMA = SchemaFactory.createForClass(User);
