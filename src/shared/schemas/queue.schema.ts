import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import type { ComplexCondition } from '../../modules/complex-search/types/complex-search.types';

/** A saved search (the API calls it a queue), collection `queues`. Ours until `smalltalk-alerts` exists. */
@Schema({ versionKey: false, collection: 'queues', timestamps: true })
export class Queue {
  @Prop({ type: String, required: true })
  public name!: string;

  @Prop({ type: SchemaTypes.Mixed, required: true })
  public query!: ComplexCondition;

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  public application!: Types.ObjectId;

  /** emails of the users who may change or delete it */
  @Prop({ type: [String], required: true })
  public admins!: string[];

  @Prop({ type: Date, default: null })
  public deletedAt!: Date | null;

  public createdAt!: Date;

  public updatedAt!: Date;
}

export const QUEUE_SCHEMA = SchemaFactory.createForClass(Queue);
QUEUE_SCHEMA.index({ application: 1, createdAt: -1 });
