import { Transform } from 'class-transformer';
import { IsMongoId, IsOptional, Matches } from 'class-validator';
import { ISO_DATE_PATTERN } from '../consts/user.consts';

/**
 * Which chats a list covers: `appIds` (comma-separated; absent = every allowed app, never more) and a range of local
 * days, both ends included (`from` / `to`, `YYYY-MM-DD`; absent = open).
 */
export class ScopeDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    String(value)
      .split(',')
      .map((appId) => appId.trim())
      .filter(Boolean),
  )
  @IsMongoId({ each: true })
  public appIds?: string[];

  @IsOptional()
  @Matches(ISO_DATE_PATTERN)
  public from?: string;

  @IsOptional()
  @Matches(ISO_DATE_PATTERN)
  public to?: string;
}
