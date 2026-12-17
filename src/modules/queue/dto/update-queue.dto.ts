import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

/** `PATCH queue/:id` body: only the fields to change. */
export class UpdateQueueDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public searchId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public name?: string;

  @IsOptional()
  @IsString()
  public color?: string;

  @IsOptional()
  @IsBoolean()
  public active?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  public words?: string[];

  @IsOptional()
  @IsNumber()
  public max?: number;
}
