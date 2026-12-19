import { ApplicationDto } from '../../modules/application/dto/application.dto';
import { AttachmentDto } from '../../modules/attachment/dto/attachment.dto';
import { ChatroomDto } from '../../modules/chatroom/dto/chatroom.dto';
import { MessageDto } from '../../modules/message/dto/message.dto';
import { UserDto } from '../../modules/user/dto/user.dto';
import { Application } from '../schemas/application.schema';
import { Attachment } from '../schemas/attachment.schema';
import { ChatRoom } from '../schemas/chat-room.schema';
import { Message } from '../schemas/message.schema';
import { User } from '../schemas/user.schema';
import { RetrievalStatus } from '../types/attachment.types';

/** What a message is built from besides itself. */
export type MessageLookup = {
  roomById: Map<string, ChatRoom>;
  attachmentById: Map<string, Attachment>;
  parentById: Map<string, Message>;
};

export function toApplicationDto(application: Application): ApplicationDto {
  const id = application._id.toHexString();
  return { _id: id, id, title: application.title, operations: application.operations ?? [] };
}

export function toChatroomDto(room: ChatRoom): ChatroomDto {
  const id = room._id.toHexString();
  return {
    _id: id,
    id,
    display_name: room.display_name,
    is_group: room.is_group,
    original_id: room.original_id,
    latest_message_datetime: room.latest_message_datetime ?? null,
    application: room.application.toHexString(),
    all_users: (room.all_users ?? []).map((userId) => userId.toHexString()),
  };
}

export function toUserDto(user: User): UserDto {
  const id = user._id.toHexString();
  return {
    _id: id,
    id,
    display_name: user.display_name,
    username: user.username,
    original_id: user.original_id,
    application: user.application.toHexString(),
  };
}

/** `download` once the collector has the file, else `request`; a status the collector wrote itself wins. */
export function retrievalStatus(attachment: Attachment): RetrievalStatus {
  if (attachment.tziuah_status) {
    return attachment.tziuah_status as RetrievalStatus;
  }
  return attachment.watson_result_filepath ? 'download' : 'request';
}

export function toAttachmentDto(attachment: Attachment): AttachmentDto {
  return {
    _id: attachment._id.toHexString(),
    attachment_id: attachment.attachment_id,
    msg_id: attachment.msg_id.toHexString(),
    chatroom_id: attachment.chatroom_id.toHexString(),
    creation_time: attachment.creation_time,
    updated_datetime: attachment.updated_datetime,
    file_extension: attachment.file_extension,
    filename: attachment.filename,
    md5: attachment.md5,
    metadata: attachment.metadata ?? {},
    watson_result_filepath: attachment.watson_result_filepath ?? '',
    size: attachment.size,
    source_phone_number: attachment.source_phone_number ?? null,
    download_method: attachment.download_method ?? null,
    s3_xml_path: attachment.s3_xml_path ?? null,
    tziuah_status: retrievalStatus(attachment),
  };
}

export function toMessageDto(message: Message, lookup: MessageLookup): MessageDto {
  const id = message._id.toHexString();
  const roomId = message.to.chat_room_id.toHexString();
  const room = lookup.roomById.get(roomId);
  const parent = message.parent_message ? lookup.parentById.get(message.parent_message.toHexString()) : undefined;
  const attachments = (message.attachments ?? []).flatMap((attachmentId) => {
    const attachment = lookup.attachmentById.get(attachmentId.toHexString());
    return attachment ? [toAttachmentDto(attachment)] : [];
  });
  /* the single-file fields describe the file only when there is exactly one */
  const onlyAttachment = attachments.length === 1 ? attachments[0] : undefined;
  const hasAttachments = attachments.length > 0;
  return {
    _id: id,
    id,
    from: {
      display_name: message.from.display_name,
      original_id: message.from.original_id,
      user_id: message.from.user_id.toHexString(),
    },
    to: {
      chat_room_id: roomId,
      original_id: room?.original_id ?? '',
      display_name: room?.display_name ?? '',
      is_group: message.to.is_group,
    },
    content: message.content,
    is_deleted: message.is_deleted,
    is_edited: message.is_edited,
    sent_datetime: message.sent_datetime,
    edited_datatime: message.edited_datetime ?? null,
    delete_datetime: message.deleted_datetime ?? null,
    parent_message: parent ? toMessageDto({ ...parent, parent_message: null }, lookup) : null,
    attachment_filename: onlyAttachment?.filename ?? null,
    attachment_size: onlyAttachment?.size ?? null,
    attachment_preview: null,
    attachment_metadata: onlyAttachment?.metadata ?? null,
    attachment_exists: hasAttachments,
    has_attachment: hasAttachments,
    has_attachments: hasAttachments,
    attachments,
    application: message.application.toHexString(),
    s3_xml_path: message.s3_xml_path ?? null,
  };
}
