import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes } from 'mongoose';

/**
 * A saved search in our `smalltalk` database, collection `saved_searches`. Shaped like the client's `SavedSearch`
 * plus its owner. Lives here until `smalltalk-alerts` exists.
 */
@Schema({ versionKey: false, collection: 'saved_searches' })
export class SavedSearch {
  @Prop({ type: String, required: true })
  public ownerEmail!: string;

  @Prop({ type: String, required: true })
  public name!: string;

  /** app scope: `'all'`, one app id or `'id1,id2'` */
  @Prop({ type: String, default: 'all' })
  public appId!: string;

  @Prop({ type: [String], default: [] })
  public contacts!: string[];

  @Prop({ type: [String], default: [] })
  public rooms!: string[];

  @Prop({ type: String, default: '' })
  public note!: string;

  /** display date, as the client writes it */
  @Prop({ type: String, default: '' })
  public created!: string;

  /** display label, as the client writes it */
  @Prop({ type: String, default: '' })
  public lastRun!: string;

  @Prop({ type: Number, default: 0 })
  public hits!: number;

  @Prop({ type: Boolean, default: false })
  public pinned!: boolean;

  /** the client's `SearchQueueMeta` */
  @Prop({ type: SchemaTypes.Mixed })
  public queue?: Record<string, unknown>;

  /** the client's query tree (`QueryGroup`) */
  @Prop({ type: SchemaTypes.Mixed, required: true })
  public tree!: Record<string, unknown>;

  /** analyst id shown on team searches */
  @Prop({ type: String })
  public owner?: string;

  /** visible to every user, not only the owner */
  @Prop({ type: Boolean, default: false })
  public shared!: boolean;

  @Prop({ type: Number, default: 0 })
  public subscriberCount!: number;
}

export const SAVED_SEARCH_SCHEMA = SchemaFactory.createForClass(SavedSearch);
SAVED_SEARCH_SCHEMA.index({ ownerEmail: 1 });
