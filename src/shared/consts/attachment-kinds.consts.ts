/** The media kind the client shows for each file extension (lower case, without the dot). */
export const EXTENSION_KINDS: Record<string, string> = {
  jpg: 'image',
  jpeg: 'image',
  png: 'image',
  webp: 'image',
  heic: 'image',
  gif: 'gif',
  mp4: 'video',
  mov: 'video',
  opus: 'audio',
  ogg: 'audio',
  m4a: 'audio',
  wav: 'audio',
  aac: 'audio',
  mp3: 'music',
  pdf: 'pdf',
  doc: 'doc',
  docx: 'doc',
  xls: 'xls',
  xlsx: 'xls',
  csv: 'csv',
  ppt: 'ppt',
  pptx: 'ppt',
  txt: 'txt',
  log: 'txt',
  zip: 'zip',
  rar: 'zip',
};

/** Kind of a file whose extension is not in `EXTENSION_KINDS`. */
export const UNKNOWN_EXTENSION_KIND = 'doc';
