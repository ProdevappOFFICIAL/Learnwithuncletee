export type ChatFileKind = 'pdf' | 'docx' | 'xlsx' | 'pptx' | 'csv' | 'text' | 'image' | 'legacy' | 'unknown';

export interface ChatFileLike {
  name?: string | null;
  mimeType?: string | null;
  url?: string | null;
  attachmentKind?: string | null;
}

const extOf = (value?: string | null) => {
  const raw = String(value ?? '').trim().toLowerCase().split(/[?#]/)[0];
  const clean = raw.startsWith('http') ? raw.split('/').pop() ?? '' : raw;
  const dot = clean.lastIndexOf('.');
  return dot >= 0 ? clean.slice(dot + 1) : '';
};

export const chatFileKind = (attachment: ChatFileLike | File): ChatFileKind => {
  const declared = 'attachmentKind' in attachment ? String(attachment.attachmentKind ?? '') : '';
  if (
    ['pdf', 'docx', 'xlsx', 'pptx', 'csv', 'text', 'image', 'legacy'].includes(declared) &&
    !(attachment instanceof File)
  ) {
    return declared as ChatFileKind;
  }
  const mime = String(
    (attachment instanceof File ? attachment.type : attachment.mimeType) ?? '',
  )
    .trim()
    .toLowerCase();
  const ext = extOf(attachment.name) || extOf('url' in attachment ? attachment.url : '');
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg'].includes(ext)) return 'image';
  if (mime.includes('wordprocessingml') || ext === 'docx') return 'docx';
  if (mime.includes('spreadsheetml') || ext === 'xlsx') return 'xlsx';
  if (mime.includes('presentationml') || ext === 'pptx') return 'pptx';
  if (['csv', 'tsv'].includes(ext) || mime === 'text/csv' || mime === 'text/tab-separated-values') return 'csv';
  if (['doc', 'xls', 'ppt'].includes(ext)) return 'legacy';
  if (mime.startsWith('text/') || ['txt', 'md', 'markdown', 'json', 'log', 'xml', 'yaml', 'yml', 'rtf'].includes(ext)) return 'text';
  return 'unknown';
};

export const CHAT_FILE_BADGES: Record<ChatFileKind, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
  xlsx: 'XLSX',
  pptx: 'PPTX',
  csv: 'CSV',
  text: 'TEXT',
  image: 'IMG',
  legacy: 'FILE',
  unknown: 'FILE',
};

export const CHAT_FILE_ACCEPT =
  'image/*,.pdf,.docx,.xlsx,.xls,.csv,.tsv,.txt,.md,.markdown,.json,.pptx,.doc,.ppt';

export const isSupportedChatFile = (file: File) => {
  const kind = chatFileKind(file);
  return kind !== 'unknown' && kind !== 'legacy';
};

export const LEGACY_FILE_MESSAGE =
  'Legacy .doc/.xls/.ppt files cannot be read. Save them as .docx/.xlsx/.pptx or PDF and try again.';
