import { IsMongoId } from 'class-validator';

/** `POST message/full/batch`. The API spells it `messagesIds`. */
export class FullBatchDto {
  @IsMongoId({ each: true })
  public messagesIds!: string[];
}
