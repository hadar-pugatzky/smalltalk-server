import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { READ_ONLY_SCHEMA_OPTIONS } from '../consts/schemas.consts';
import type { AttachmentMetadata } from '../types/attachment.types';

/** An attachment in the read-only database, as the collector writes it. This server never writes it. */
@Schema(READ_ONLY_SCHEMA_OPTIONS)
export class Attachment {
  public _id!: Types.ObjectId;

  /** the attachment's id on the source platform */
  @Prop({ type: String })
  public attachment_id!: string;

  @Prop({ type: SchemaTypes.ObjectId })
  public msg_id!: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId })
  public chatroom_id!: Types.ObjectId;

  @Prop({ type: Date })
  public creation_time!: Date;

  @Prop({ type: Date })
  public updated_datetime!: Date;

  @Prop({ type: String })
  public filename!: string;

  @Prop({ type: String })
  public file_extension!: string;

  /** bytes */
  @Prop({ type: Number })
  public size!: number;

  @Prop({ type: String })
  public md5!: string;

  @Prop({ type: Object })
  public metadata!: AttachmentMetadata;

  /** S3 location; not empty once the file has been downloaded */
  @Prop({ type: String })
  public watson_result_filepath!: string;

  @Prop({ type: String, default: null })
  public tziuah_status!: string | null;

  @Prop({ type: String })
  public source_phone_number!: string;

  @Prop({ type: String, default: null })
  public download_method!: string | null;

  @Prop({ type: Number, default: null })
  public s3_xml_path!: number | null;

  @Prop({ type: Number, default: null })
  public xml_message_subtype!: number | null;
}

export const ATTACHMENT_SCHEMA = SchemaFactory.createForClass(Attachment);
ATTACHMENT_SCHEMA.index({ chatroom_id: 1, creation_time: -1 });
ATTACHMENT_SCHEMA.index({ msg_id: 1 });
