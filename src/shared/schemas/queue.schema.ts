import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** A queue on a saved search, collection `queues` in our `smalltalk` database. */
@Schema({ versionKey: false, collection: 'queues' })
export class Queue {
  @Prop({ type: String, required: true })
  public ownerEmail!: string;

  @Prop({ type: String, required: true })
  public searchId!: string;

  @Prop({ type: String, required: true })
  public name!: string;

  @Prop({ type: String, default: '' })
  public color!: string;

  /** analyst id shown on team queues */
  @Prop({ type: String })
  public owner?: string;

  @Prop({ type: Boolean, default: true })
  public active!: boolean;

  @Prop({ type: [String], default: [] })
  public words!: string[];

  @Prop({ type: Number })
  public max?: number;

  /** visible to every user, not only the owner */
  @Prop({ type: Boolean, default: false })
  public shared!: boolean;
}

export const QUEUE_SCHEMA = SchemaFactory.createForClass(Queue);
QUEUE_SCHEMA.index({ ownerEmail: 1 });
