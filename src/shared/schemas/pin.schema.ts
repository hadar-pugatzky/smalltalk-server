import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import type { PinKind } from '../types/pin.types';

/** An application or contact a user pinned, collection `pins` in our `smalltalk` database. */
@Schema({ versionKey: false, collection: 'pins' })
export class Pin {
  @Prop({ type: String, required: true })
  public ownerEmail!: string;

  @Prop({ type: String, required: true })
  public kind!: PinKind;

  /** the application's or the contact's id */
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  public targetId!: Types.ObjectId;
}

export const PIN_SCHEMA = SchemaFactory.createForClass(Pin);
PIN_SCHEMA.index({ ownerEmail: 1, kind: 1, targetId: 1 }, { unique: true });
