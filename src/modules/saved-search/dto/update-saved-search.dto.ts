import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString } from 'class-validator';

/** `PATCH saved-search/:id` body: only the fields to change. */
export class UpdateSavedSearchDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public name?: string;

  /** the client's query tree (`QueryGroup`) */
  @IsOptional()
  @IsObject()
  public tree?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  public appId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  public contacts?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  public rooms?: string[];

  @IsOptional()
  @IsString()
  public note?: string;

  @IsOptional()
  @IsString()
  public created?: string;

  @IsOptional()
  @IsString()
  public lastRun?: string;

  @IsOptional()
  @IsNumber()
  public hits?: number;

  @IsOptional()
  @IsBoolean()
  public pinned?: boolean;

  /** the client's `SearchQueueMeta` */
  @IsOptional()
  @IsObject()
  public queue?: Record<string, unknown>;

  @IsOptional()
  @IsNumber()
  public subscriberCount?: number;
}
