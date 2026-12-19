import { IsArray, IsNotEmpty, IsString } from 'class-validator';

/** `POST message/translate/new` and `/1234`. */
export class TranslateBodyDto {
  @IsArray()
  @IsString({ each: true })
  public data!: string[];

  @IsString()
  @IsNotEmpty()
  public lang!: string;
}
