/** Free-form metadata of an attachment; the known keys are the ones the UI reads. */
export type AttachmentMetadata = { duration?: string; pages?: number; [field: string]: unknown };

/** Whether the file can be fetched: already collected, can be asked for, or neither. */
export type RetrievalStatus = 'download' | 'request' | 'disable' | 'none';
