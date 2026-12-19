import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** The last version whose news a user has seen, collection `versions_seen` in our `smalltalk` database. */
@Schema({ versionKey: false, collection: 'versions_seen' })
export class VersionSeen {
  @Prop({ type: String, required: true })
  public username!: string;

  @Prop({ type: String, required: true })
  public version!: string;
}

export const VERSION_SEEN_SCHEMA = SchemaFactory.createForClass(VersionSeen);
VERSION_SEEN_SCHEMA.index({ username: 1 }, { unique: true });
