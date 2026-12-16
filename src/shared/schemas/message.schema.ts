import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { READ_ONLY_SCHEMA_OPTIONS } from '../consts/schemas.consts';

/** A message in the read-only database, as the collector writes it. This server never writes it. */
@Schema(READ_ONLY_SCHEMA_OPTIONS)
export class Message {
  public _id!: Types.ObjectId;

  @Prop(
    raw({
      /** the name as the collector recorded it */
      display_name: { type: String },
      /** the sender's id on the source platform */
      original_id: { type: String },
      /** the read pipeline looks this up in `users` for the real display name */
      user_id: { type: SchemaTypes.ObjectId },
    }),
  )
  public from!: { display_name: string; original_id: string; user_id: Types.ObjectId };

  @Prop(raw({ chat_room_id: { type: SchemaTypes.ObjectId }, is_group: { type: Boolean } }))
  public to!: { chat_room_id: Types.ObjectId; is_group: boolean };

  @Prop({ type: String })
  public content!: string;

  /** sort key for paging */
  @Prop({ type: Date })
  public sent_datetime!: Date;

  @Prop({ type: Boolean })
  public is_deleted!: boolean;

  @Prop({ type: Date, default: null })
  public deleted_datetime!: Date | null;

  @Prop({ type: Boolean })
  public is_edited!: boolean;

  @Prop({ type: Date, default: null })
  public edited_datetime!: Date | null;

  /** the message this one replies to */
  @Prop({ type: SchemaTypes.ObjectId, default: null })
  public parent_message!: Types.ObjectId | null;

  /** the app the message came from; what `allowedApps` refers to */
  @Prop({ type: SchemaTypes.ObjectId })
  public application!: Types.ObjectId;

  /** the message's id on the source platform */
  @Prop({ type: String })
  public original_id!: string;

  /* older single-attachment fields; `attachments` is the source of truth */
  @Prop({ type: String, default: null })
  public attachment_filename!: string | null;

  @Prop({ type: String, default: null })
  public attachment_size!: string | null;

  @Prop({ type: String, default: null })
  public attachment_metadata!: string | null;

  @Prop({ type: Boolean })
  public attachment_exists!: boolean;

  @Prop({ type: Boolean, default: null })
  public has_attachment!: boolean | null;

  @Prop({ type: String, default: null })
  public s3_xml_path!: string | null;

  @Prop({ type: [SchemaTypes.ObjectId] })
  public attachments!: Types.ObjectId[];
}

export const MESSAGE_SCHEMA = SchemaFactory.createForClass(Message);
MESSAGE_SCHEMA.index({ 'to.chat_room_id': 1, sent_datetime: -1 });
MESSAGE_SCHEMA.index({ application: 1 });
MESSAGE_SCHEMA.index({ parent_message: 1 });
