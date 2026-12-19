import { Transform } from 'class-transformer';
import { IsArray, IsString } from 'class-validator';

/** `POST user/ids`; a single id is wrapped in an array. */
export class UserIdsDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? [value] : value))
  @IsArray()
  @IsString({ each: true })
  public ids!: string[];
}
