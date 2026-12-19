import { IsString } from 'class-validator';

/** `GET message/translate/text`: one text. */
export class TranslateTextDto {
  @IsString()
  public data!: string;
}
