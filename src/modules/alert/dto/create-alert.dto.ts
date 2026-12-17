import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

/** `POST alert` body. */
export class CreateAlertDto {
  @IsString()
  @IsNotEmpty()
  public name!: string;

  @IsString()
  @IsNotEmpty()
  public searchId!: string;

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
