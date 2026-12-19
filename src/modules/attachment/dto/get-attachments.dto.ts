import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

/** Attachment lists: here `limit` 0 (the default) means no limit. */
export class GetAttachmentsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  public skip: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  public limit: number = 0;
}
