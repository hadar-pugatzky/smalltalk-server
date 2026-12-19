import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { DEFAULT_PREFERENCES } from '../consts/preferences.consts';

/** One user's settings, collection `preferences` in our `smalltalk` database. Created on first read. */
@Schema({ versionKey: false, collection: 'preferences' })
export class Preferences {
  @Prop({ type: String, required: true })
  public username!: string;

  @Prop({ type: Boolean, default: DEFAULT_PREFERENCES.enableSmartSummaries })
  public enableSmartSummaries!: boolean;

  @Prop({ type: Boolean, default: DEFAULT_PREFERENCES.showHeadingPreview })
  public showHeadingPreview!: boolean;

  @Prop({ type: Boolean, default: DEFAULT_PREFERENCES.includeAttachments })
  public includeAttachments!: boolean;

  @Prop({ type: Number, default: DEFAULT_PREFERENCES.daysRange })
  public daysRange!: number;
}

export const PREFERENCES_SCHEMA = SchemaFactory.createForClass(Preferences);
PREFERENCES_SCHEMA.index({ username: 1 }, { unique: true });
