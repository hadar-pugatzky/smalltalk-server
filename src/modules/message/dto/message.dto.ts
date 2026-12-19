import { AttachmentMetadata } from '../../../shared/types/attachment.types';
import { ApplicationDto } from '../../application/dto/application.dto';
import { AttachmentDto } from '../../attachment/dto/attachment.dto';
import { ChatroomDto } from '../../chatroom/dto/chatroom.dto';

/** A message as the API returns it, field names as in docs/inner-api-reference.md (typos included). */
export type MessageDto = {
  _id: string;
  id: string;
  from: { display_name: string; original_id: string; user_id: string };
  to: { chat_room_id: string; original_id: string; display_name: string; is_group: boolean };
  content: string;
  is_deleted: boolean;
  is_edited: boolean;
  sent_datetime: Date;
  /** sic: the API's name for the edit time */
  edited_datatime: Date | null;
  delete_datetime: Date | null;
  /** the message this one replies to; its own `parent_message` is always `null` */
  parent_message: MessageDto | null;
  attachment_filename: string | null;
  attachment_size: number | null;
  attachment_preview: Record<string, unknown> | null;
  attachment_metadata: AttachmentMetadata | null;
  attachment_exists: boolean;
  has_attachment: boolean;
  has_attachments: boolean;
  attachments: AttachmentDto[];
  application: string;
  s3_xml_path: string | null;
};

/** A message with its application and chatroom as objects. */
export type FullMessageDto = Omit<MessageDto, 'application'> & {
  application: ApplicationDto | null;
  chatroom: ChatroomDto | null;
};
