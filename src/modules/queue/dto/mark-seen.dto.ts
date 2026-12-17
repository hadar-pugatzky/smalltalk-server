import { ArrayNotEmpty, IsArray, IsString } from 'class-validator';

/** `POST queue/seen` body: the items the user saw, and when (`HH:MM`, as the client shows it). */
export class MarkSeenDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  public itemIds!: string[];

  @IsString()
  public at!: string;
}
