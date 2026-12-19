import { IsMongoId } from 'class-validator';

/** `POST queues/duplicate`. */
export class DuplicateQueueDto {
  @IsMongoId()
  public queueId!: string;
}
