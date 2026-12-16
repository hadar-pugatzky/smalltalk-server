import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { READ_ONLY_SCHEMA_OPTIONS } from '../consts/schemas.consts';

/** A capsule (a named OR-set of words) in the `vectavor` database, collection `capsules`. Read-only. */
@Schema({ ...READ_ONLY_SCHEMA_OPTIONS, collection: 'capsules' })
export class Capsule {
  @Prop({ type: String })
  public originId!: string;

  @Prop({ type: String })
  public name!: string;

  @Prop({ type: String })
  public description!: string;

  @Prop({ type: String })
  public created_by!: string;

  /** ISO date string */
  @Prop({ type: String })
  public updatedAt!: string;

  @Prop({ type: [String] })
  public terms!: string[];
}

export const CAPSULE_SCHEMA = SchemaFactory.createForClass(Capsule);
