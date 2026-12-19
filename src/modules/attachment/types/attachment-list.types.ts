export type AttachmentGroup = 'all' | 'media' | 'documents';

/** `POST attachment-actions`: a status, or a receipt when the file was asked for (its shape is not documented). */
export type AttachmentActionResult =
  'not_found' | 'download' | 'disable' | 'missing_id_error' | { attachmentId: string; status: 'sent' };

export type RequestAllResult = {
  total: number;
  results: { attachmentId: string; status: 'sent' | 'failed'; error?: string }[];
};
