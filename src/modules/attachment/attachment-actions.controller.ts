import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { AttachmentService } from './attachment.service';
import { AttachmentActionDto } from './dto/attachment-action.dto';
import type { AttachmentActionResult, RequestAllResult } from './types/attachment-list.types';

/** Asking for files that were not collected yet. */
@Controller('attachment-actions')
export class AttachmentActionsController {
  public constructor(private readonly _attachmentService: AttachmentService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  public async request(
    @Body() body: AttachmentActionDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<AttachmentActionResult> {
    const { attachmentId } = body;
    return this._attachmentService.request(attachmentId, token);
  }

  @Get(':id/request-all-by-chatroom')
  public async requestAll(
    @Param('id') id: string,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<RequestAllResult> {
    return this._attachmentService.requestAll(id, token);
  }
}
