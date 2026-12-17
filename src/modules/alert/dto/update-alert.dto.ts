import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

/** `PATCH alert/:id` body: only the fields to change. */
export class UpdateAlertDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public searchId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  public channels?: string[];

  @IsOptional()
  @IsBoolean()
  public active?: boolean;

  @IsOptional()
  @IsString()
  public lastTriggered?: string;

  @IsOptional()
  @IsNumber()
  public hitsLast24Hours?: number;
}
