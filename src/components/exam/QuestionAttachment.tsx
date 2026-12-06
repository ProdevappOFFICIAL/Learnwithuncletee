import { useEffect, useState } from 'react';
import { FileText, Image as ImageIcon } from 'lucide-react';

type AttachmentKind = 'checking' | 'image' | 'file' | 'offline';

const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|avif|bmp|svg)(\?|#|$)/i;
const FILE_EXTENSION = /\.(pdf|docx?|xlsx?|pptx?|zip|rar|txt|csv|mp3|mp4|mov|wav)(\?|#|$)/i;
const OPENABLE = /^(https?:|data:|blob:)/i;

/** UploadThing URLs are extensionless, so remember what a HEAD request found. */
const kindCache = new Map<string, 'image' | 'file'>();

export const isOpenableAttachment = (src: string) =>
  OPENABLE.test(src) || src.startsWith('/');

const isImageByExtension = (src: string) =>
  /^data:image\//i.test(src) || IMAGE_EXTENSION.test(src);

const initialKind = (src: string): AttachmentKind => {
  if (!isOpenableAttachment(src)) return 'offline';
  if (isImageByExtension(src)) return 'image';
  if (FILE_EXTENSION.test(src)) return 'file';
  return kindCache.get(src) ?? 'checking';
};

/**
 * Resolve an attachment to an image or a download link. Extension checks cover
 * offline paths; extensionless online URLs (UploadThing) are probed with HEAD
 * so PDFs are never rendered as broken images.
 */
const useAttachmentKind = (src: string): AttachmentKind => {
  const [kind, setKind] = useState<AttachmentKind>(() => initialKind(src));

  useEffect(() => {
    const initial = initialKind(src);
    setKind(initial);
    if (initial !== 'checking') return;

    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    fetch(src, { method: 'HEAD', signal: controller.signal })
      .then((response) => {
        if (!response.ok) return 'image';
        const type = (response.headers.get('content-type') ?? '').toLowerCase();
        // No/opaque type: let the <img> decide and fall back on error.
        if (!type || type === 'application/octet-stream') return 'image';
        return type.startsWith('image/') ? 'image' : 'file';
      })
      .catch((): 'image' | 'file' => {
        // HEAD can be blocked even when the image itself will load; let the
        // <img> try and fall back to a file link if it errors.
        return 'image';
      })
      .then((resolved: 'image' | 'file') => {
        if (!active) return;
        kindCache.set(src, resolved);
        setKind(resolved);
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [src]);

  return kind;
};

export const QuestionAttachment = ({
  src,
  alt,
  onOpenImage,
  className = '',
}: {
  src: string;
  alt: string;
  /** When supplied, the rendered image becomes a button (e.g. open a lightbox). */
  onOpenImage?: () => void;
  className?: string;
}) => {
  const file = src.trim();
  const kind = useAttachmentKind(file);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [file]);

  if (!file) return null;

  if (kind === 'offline') {
    return (
      <div className={`mt-5 rounded border border-line bg-cream px-4 py-3 ${className}`}>
        <p className="text-xs font-bold uppercase tracking-widest text-muted">Attachment</p>
        <p className="mt-1.5 break-all font-mono text-xs text-muted">
          Offline file: {file} <span className="font-sans">(available on exam devices)</span>
        </p>
      </div>
    );
  }

  if (kind === 'checking') {
    return (
      <div className={`mt-5 ${className}`} aria-label="Loading question attachment">
        <p className="animate-pulse text-xs font-semibold text-muted">Loading attachment…</p>
      </div>
    );
  }

  if (kind === 'file' || failed) {
    return (
      <div className={`mt-5 ${className}`}>
        <a
          href={file}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center gap-2 rounded border border-line bg-white px-4 text-xs font-bold text-brand-700 hover:border-brand-500 hover:bg-brand-50"
        >
          <FileText size={14} aria-hidden="true" /> Open attachment
        </a>
      </div>
    );
  }

  const image = (
    <img
      src={file}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        kindCache.set(file, 'file');
        setFailed(true);
      }}
      className="mx-auto max-h-[420px] w-auto max-w-full rounded border border-line bg-cream object-contain"
    />
  );

  return (
    <figure className={`mt-5 ${className}`}>
      {onOpenImage ? (
        <button
          type="button"
          onClick={onOpenImage}
          title="Open image full size"
          className="block w-full cursor-zoom-in"
        >
          {image}
        </button>
      ) : (
        <a href={file} target="_blank" rel="noreferrer" title="Open image full size" className="block w-full">
          {image}
        </a>
      )}
      <figcaption className="mt-2 text-center text-[11px] font-semibold text-muted">
        <ImageIcon size={12} aria-hidden="true" className="mr-1 inline" />
        Question image{onOpenImage ? ' — open full size' : ''}
      </figcaption>
    </figure>
  );
};
