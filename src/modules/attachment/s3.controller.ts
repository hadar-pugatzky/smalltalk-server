import { Controller, Get, Query } from '@nestjs/common';
import { GetFullVerifiedTokenWithApiKey } from '../../shared/auth/full-verified-token-with-apikey.decorator';
import type { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { AttachmentService } from './attachment.service';
import { GetFileDto } from './dto/get-file.dto';

/** File contents. */
@Controller('s3')
export class S3Controller {
  public constructor(private readonly _attachmentService: AttachmentService) {}

  @Get('attachment')
  public async getFile(
    @Query() query: GetFileDto,
    @GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken,
  ): Promise<never> {
    return this._attachmentService.getFile(query.s3_param, token);
  }
}
