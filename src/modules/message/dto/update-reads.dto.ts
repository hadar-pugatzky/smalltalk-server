import { ArrayNotEmpty, IsMongoId } from 'class-validator';

/** `POST message/update-reads`: the messages the user has read. */
export class UpdateReadsDto {
  @ArrayNotEmpty()
  @IsMongoId({ each: true })
  public messageIds!: string[];
}
