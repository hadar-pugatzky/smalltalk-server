import { IsOptional, IsString } from 'class-validator';

/** `POST attachment-actions`; without an id the answer is `missing_id_error`. */
export class AttachmentActionDto {
  @IsOptional()
  @IsString()
  public attachmentId?: string;
}
