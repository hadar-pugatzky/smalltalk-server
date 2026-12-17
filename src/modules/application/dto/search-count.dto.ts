import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

/** `GET application/search/count`: messages of `applicationId` whose content contains `phrase`. */
export class SearchCountDto {
  @IsMongoId()
  public applicationId!: string;

  @IsString()
  @IsNotEmpty()
  public phrase!: string;
}
