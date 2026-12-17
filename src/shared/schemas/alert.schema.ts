import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** An alert on a saved search, collection `alerts` in our `smalltalk` database. Owner only. */
@Schema({ versionKey: false, collection: 'alerts' })
export class Alert {
  @Prop({ type: String, required: true })
  public ownerEmail!: string;

  @Prop({ type: String, required: true })
  public name!: string;

  @Prop({ type: String, required: true })
  public searchId!: string;

  @Prop({ type: [String], default: [] })
  public channels!: string[];

  @Prop({ type: Boolean, default: true })
  public active!: boolean;

  /** display label, as the client writes it */
  @Prop({ type: String, default: '' })
  public lastTriggered!: string;

  @Prop({ type: Number, default: 0 })
  public hitsLast24Hours!: number;
}

export const ALERT_SCHEMA = SchemaFactory.createForClass(Alert);
ALERT_SCHEMA.index({ ownerEmail: 1 });
