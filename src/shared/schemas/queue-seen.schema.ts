import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** A queue item someone marked seen, collection `queue_seen`. Shared by the team: one record per item. */
@Schema({ versionKey: false, collection: 'queue_seen' })
export class QueueSeen {
  /** the client's queue item id (`<queueId>|<messageId>`) */
  @Prop({ type: String, required: true })
  public itemId!: string;

  /** who marked it: a user's email, or an analyst id in the mock data */
  @Prop({ type: String, required: true })
  public by!: string;

  /** display time (`HH:MM`), as the client writes it */
  @Prop({ type: String, required: true })
  public at!: string;
}

export const QUEUE_SEEN_SCHEMA = SchemaFactory.createForClass(QueueSeen);
QUEUE_SEEN_SCHEMA.index({ itemId: 1 }, { unique: true });
