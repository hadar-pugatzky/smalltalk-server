import { IsOptional, IsString } from 'class-validator';

/** A row picked from a big search: the chatroom's and the sender's `original_id`. */
export class SearchRowDto {
  @IsString()
  public to!: string;

  @IsOptional()
  @IsString()
  public from?: string;
}
