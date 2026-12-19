import { Controller, Get, Param, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { ListedAttachmentDto } from './dto/attachment.dto';
import { AttachmentService } from './attachment.service';
import { GetAttachmentsDto } from './dto/get-attachments.dto';

/** A chatroom's files (`:id` is the chatroom's id). A chatroom the user may not see has none. */
@Controller('attachment')
export class AttachmentController {
  public constructor(private readonly _attachmentService: AttachmentService) {}

  @Get(':id/media-count')
  public async mediaCount(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<string> {
    return this._attachmentService.mediaCount(id, token);
  }

  @Get(':id/all-media')
  public async getAllMedia(
    @Param('id') id: string,
    @Query() query: GetAttachmentsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ListedAttachmentDto[]> {
    const { skip, limit } = query;
    return this._attachmentService.getAll(id, 'all', skip, limit, token);
  }

  @Get(':id/media')
  public async getMedia(
    @Param('id') id: string,
    @Query() query: GetAttachmentsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ListedAttachmentDto[]> {
    const { skip, limit } = query;
    return this._attachmentService.getAll(id, 'media', skip, limit, token);
  }

  @Get(':id/documents')
  public async getDocuments(
    @Param('id') id: string,
    @Query() query: GetAttachmentsDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<ListedAttachmentDto[]> {
    const { skip, limit } = query;
    return this._attachmentService.getAll(id, 'documents', skip, limit, token);
  }
}
