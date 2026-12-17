import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

/** `POST queue` body. `owner` and `shared` (team queues) are not writable. */
export class CreateQueueDto {
  @IsString()
  @IsNotEmpty()
  public searchId!: string;

  @IsString()
  @IsNotEmpty()
  public name!: string;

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
