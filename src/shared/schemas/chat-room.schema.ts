import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { READ_ONLY_SCHEMA_OPTIONS } from '../consts/schemas.consts';

/** A chat room in the read-only database, as the collector writes it. This server never writes it. */
@Schema(READ_ONLY_SCHEMA_OPTIONS)
export class ChatRoom {
  public _id!: Types.ObjectId;

  @Prop({ type: String })
  public display_name!: string;

  @Prop({ type: Boolean })
  public is_group!: boolean;

  @Prop({ type: String })
  public original_id!: string;

  @Prop({ type: Date, default: null })
  public latest_message_datetime!: Date | null;

  @Prop({ type: SchemaTypes.ObjectId })
  public application!: Types.ObjectId;

  @Prop({ type: [SchemaTypes.ObjectId] })
  public all_users!: Types.ObjectId[];
}

export const CHAT_ROOM_SCHEMA = SchemaFactory.createForClass(ChatRoom);
CHAT_ROOM_SCHEMA.index({ application: 1, latest_message_datetime: -1 });
CHAT_ROOM_SCHEMA.index({ all_users: 1 });
