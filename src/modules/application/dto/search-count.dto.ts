import { Type } from 'class-transformer';
import { IsDate, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** `GET application/search/count`: messages of `applicationId` in the window whose content contains `phrase`. */
export class SearchCountDto {
  @IsMongoId()
  public applicationId!: string;

  @IsString()
  @IsNotEmpty()
  public phrase!: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public fromDatetime?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public toDatetime?: Date;
}
