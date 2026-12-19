import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

/** `GET message/translate`: `data` repeated once per text. */
export class TranslateQueryDto {
  @Transform(({ value }: { value: unknown }) => (Array.isArray(value) ? (value as unknown[]) : [value]))
  @IsString({ each: true })
  public data!: string[];

  @IsString()
  @IsNotEmpty()
  public lang!: string;
}
