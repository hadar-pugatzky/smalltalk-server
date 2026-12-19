import { IsNotEmpty, IsString } from 'class-validator';

/** `GET s3/attachment`: `s3_param` is the attachment's id. */
export class GetFileDto {
  @IsString()
  @IsNotEmpty()
  public s3_param!: string;
}
