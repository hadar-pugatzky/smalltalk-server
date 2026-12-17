import { ArrayMaxSize, IsArray, IsMongoId } from 'class-validator';
import { PEOPLE_BULK_MAX } from '../consts/user.consts';

/** `POST user/bulk`: the people with these ids. */
export class PeopleBulkDto {
  @IsArray()
  @ArrayMaxSize(PEOPLE_BULK_MAX)
  @IsMongoId({ each: true })
  public ids!: string[];
}
