import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { READ_ONLY_SCHEMA_OPTIONS } from '../consts/schemas.consts';

/** An application (the app a message came from) in the read-only database. Guessed shape until the real one is known. */
@Schema(READ_ONLY_SCHEMA_OPTIONS)
export class Application {
  public _id!: Types.ObjectId;

  @Prop({ type: String })
  public name!: string;

  @Prop({ type: String })
  public original_id!: string;
}

export const APPLICATION_SCHEMA = SchemaFactory.createForClass(Application);
