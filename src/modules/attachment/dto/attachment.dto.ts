import { AttachmentMetadata, RetrievalStatus } from '../../../shared/types/attachment.types';
import { MessageDto } from '../../message/dto/message.dto';

/** An attachment as the API returns it. */
export type AttachmentDto = {
  _id: string;
  attachment_id: string;
  msg_id: string;
  chatroom_id: string;
  creation_time: Date;
  updated_datetime: Date;
  file_extension: string;
  filename: string;
  md5: string;
  metadata: AttachmentMetadata;
  watson_result_filepath: string;
  size: number;
  source_phone_number: string | null;
  download_method: string | null;
  s3_xml_path: number | null;
  tziuah_status: RetrievalStatus;
};

/** An attachment in a list: with the message it was sent in (absent when that message is gone). */
export type ListedAttachmentDto = AttachmentDto & { msg?: MessageDto };
