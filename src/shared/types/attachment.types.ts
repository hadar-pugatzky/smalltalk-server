/** Free-form metadata of an attachment; the known keys are the ones the UI reads. */
export type AttachmentMetadata = { duration?: string; pages?: number; [field: string]: unknown };
