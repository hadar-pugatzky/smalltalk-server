import { Type } from 'class-transformer';
import { IsDate, IsMongoId, IsOptional } from 'class-validator';

/** `GET message/has-more`: the window that is already loaded. */
export class HasMoreDto {
  @IsMongoId()
  public chatRoomId!: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public fromDatetime?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public toDatetime?: Date;
}
