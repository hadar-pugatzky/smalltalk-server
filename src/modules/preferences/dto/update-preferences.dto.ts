import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

/** `POST preferences/update`: any of the settings; an empty body changes nothing. `username` is never changed. */
export class UpdatePreferencesDto {
  @IsOptional()
  @IsBoolean()
  public enableSmartSummaries?: boolean;

  @IsOptional()
  @IsBoolean()
  public showHeadingPreview?: boolean;

  @IsOptional()
  @IsBoolean()
  public includeAttachments?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  public daysRange?: number;
}
