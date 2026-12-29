import { useEffect, useState } from 'react';
import { Download, FileText, Loader2, X } from 'lucide-react';

/** Force an immediate file download without opening a new browser tab. */
export async function downloadAttachmentFile(url: string, filename?: string | null) {
  const name = String(filename ?? '').trim() || 'attachment';
  try {
    const response = await fetch(url, { credentials: 'omit' });
    if (!response.ok) throw new Error(`Download failed (${response.status})`);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = name;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
  } catch {
    // Fallback: let the browser download via the anchor attribute (no target=_blank).
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }
}

export interface PreviewAttachment {
  url: string;
  name: string;
  mimeType?: string | null;
  sizeBytes?: number | null;
}

export type AttachmentKind = 'image' | 'audio' | 'video' | 'pdf' | 'file';

export function attachmentKind(attachment: {
  url: string;
  name?: string | null;
  mimeType?: string | null;
}): AttachmentKind {
  const mime = String(attachment.mimeType ?? '').toLowerCase();
  const url = String(attachment.url ?? '').toLowerCase();
  const name = String(attachment.name ?? '').toLowerCase();
  const extOf = (value: string) => {
    const clean = value.split('?')[0].split('#')[0];
    const dot = clean.lastIndexOf('.');
    return dot >= 0 ? clean.slice(dot + 1) : '';
  };
  const ext = extOf(name) || extOf(url);
  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'].includes(ext)) return 'image';
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'webm', 'm4a', 'aac', 'opus'].includes(ext)) return 'audio';
  if (mime.startsWith('video/') || ['mp4', 'mov', 'webm', 'm4v', 'ogv'].includes(ext)) return 'video';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  return 'file';
}

const formatBytes = (bytes?: number | null) => {
  if (bytes === null || bytes === undefined) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export function AttachmentPreviewDialog({
  attachment,
  onClose,
}: {
  attachment: PreviewAttachment | null;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    setDownloading(false);
    setDownloadError(null);
  }, [attachment]);

  useEffect(() => {
    if (!attachment) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [attachment, onClose]);

  if (!attachment) return null;

  const download = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadAttachmentFile(attachment.url, attachment.name);
    } catch {
      setDownloadError('Could not download this file. Please try again.');
    } finally {
      setDownloading(false);
    }
  };
  const kind = attachmentKind(attachment);
  const size = formatBytes(attachment.sizeBytes);
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${attachment.name}`}
    >
      <button
        type="button"
        aria-label="Close preview"
        onClick={onClose}
        className="absolute inset-0 bg-brand-900/80 backdrop-blur-sm"
      />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-ink">{attachment.name}</p>
            <p className="text-[11px] uppercase tracking-wide text-muted">
              {kind === 'file' ? 'File' : kind} {size ? `· ${size}` : ''}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void download()}
              disabled={downloading}
              className="inline-flex min-h-9 items-center rounded border border-line bg-white px-3 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 size={13} className="mr-1.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download size={13} className="mr-1.5" aria-hidden="true" />
              )}
              {downloading ? 'Downloading…' : 'Download'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>
        {downloadError && (
          <p role="alert" className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800">
            {downloadError}
          </p>
        )}
        <div className="min-h-0 flex-1 overflow-auto bg-[#0b1f16] p-3 sm:p-5">
          {kind === 'image' ? (
            <img
              src={attachment.url}
              alt={attachment.name}
              className="mx-auto max-h-[74vh] max-w-full rounded object-contain"
            />
          ) : kind === 'video' ? (
            <video controls autoPlay src={attachment.url} className="mx-auto max-h-[74vh] w-full rounded" />
          ) : kind === 'audio' ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-4 rounded-xl bg-white/5 p-6 text-white">
              <span className="text-sm font-bold">{attachment.name}</span>
              <audio controls autoPlay src={attachment.url} className="w-full max-w-xl" />
            </div>
          ) : kind === 'pdf' ? (
            <iframe
              src={attachment.url}
              title={attachment.name}
              className="h-[74vh] w-full rounded bg-white"
            />
          ) : (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl bg-white/5 p-6 text-center text-white/85">
              <FileText size={40} aria-hidden="true" />
              <p className="text-sm font-bold">{attachment.name}</p>
              <p className="text-xs text-white/60">
                Inline preview is not available for this file type. Use Download to open it.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
