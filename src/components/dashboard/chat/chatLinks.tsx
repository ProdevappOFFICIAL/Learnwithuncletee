import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Link2, X } from 'lucide-react';
import { apiPost } from '@/lib/api';

export interface LinkPreviewData {
  url: string;
  domain: string;
  title: string;
  description?: string;
  image?: string;
  favicon?: string;
  siteName?: string;
}

const LINK_PATTERN = /(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;

export const normaliseClientLink = (raw: string): string | null => {
  const decoded = String(raw ?? '').trim();
  if (!decoded) return null;
  const found = /(?:https?:\/\/|www\.)[^\s<>"'`]+/i.exec(decoded);
  let value = (found ? found[0] : decoded).replace(/[)\].,;:!?'">]+$/g, '');
  if (!value) return null;
  if (/^www\./i.test(value)) value = `https://${value}`;
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname.includes('.') || parsed.hostname === 'localhost') return null;
    return parsed.toString();
  } catch {
    return null;
  }
};

/** First http(s) link in a message body (bare `www.` links included). */
export const extractFirstLink = (text?: string | null): string | null => {
  const matches = String(text ?? '').match(LINK_PATTERN) ?? [];
  for (const match of matches) {
    const url = normaliseClientLink(match);
    if (url) return url;
  }
  return null;
};

/** Extract every unique link in a draft (reserved for future multi-link previews). */
export const extractLinks = (text?: string | null): string[] => {
  const matches = String(text ?? '').match(LINK_PATTERN) ?? [];
  const seen = new Set<string>();
  const links: string[] = [];
  for (const match of matches) {
    const url = normaliseClientLink(match);
    if (url && !seen.has(url)) {
      seen.add(url);
      links.push(url);
    }
  }
  return links;
};

export const useLinkPreview = (url: string | null | undefined) =>
  useQuery<LinkPreviewData>({
    queryKey: ['chat-link-preview', url],
    queryFn: async () => (await apiPost<LinkPreviewData>('/chat/link-preview', { url })).data,
    enabled: Boolean(url),
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
    retry: false,
  });

function Thumb({
  preview,
  size = 'md',
}: {
  preview: LinkPreviewData;
  size?: 'sm' | 'md';
}) {
  const [failed, setFailed] = useState(false);
  const box = size === 'sm' ? 'h-12 w-12' : 'h-auto w-20 self-stretch sm:w-24';
  if (preview.image && !failed) {
    return (
      <span className={`${box} shrink-0 overflow-hidden rounded-lg bg-cream`}>
        <img
          src={preview.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }
  return (
    <span
      className={`${box} flex shrink-0 items-center justify-center rounded-lg bg-cream text-brand-700`}
    >
      <Link2 size={18} aria-hidden="true" />
    </span>
  );
}

const domainLetter = (preview: LinkPreviewData) =>
  (preview.siteName || preview.domain || '?').replace(/^www\./i, '').charAt(0).toUpperCase() || '?';

function Favicon({ preview, dark }: { preview: LinkPreviewData; dark?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (preview.favicon && !failed) {
    return (
      <img
        src={preview.favicon}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-3.5 w-3.5 shrink-0 rounded-sm object-contain"
      />
    );
  }
  return (
    <span
      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm text-[8px] font-extrabold ${
        dark ? 'bg-white/20 text-white' : 'bg-brand-900 text-lime-accent'
      }`}
      aria-hidden="true"
    >
      {domainLetter(preview)}
    </span>
  );
}

/**
 * Flat, bordered link preview card — used in the composer before sending and
 * inside sent bubbles. Never uses drop shadows.
 */
export const LinkPreviewCard = ({
  preview,
  dark = false,
  onDismiss,
  className = '',
}: {
  preview: LinkPreviewData;
  dark?: boolean;
  onDismiss?: () => void;
  className?: string;
}) => (
  <div
    className={`group/link relative flex w-full max-w-[420px] items-stretch overflow-hidden rounded-2xl border text-left ${
      dark ? 'border-white/15 bg-white/10 text-white' : 'border-line bg-white text-ink'
    } ${className}`}
  >
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer"
      title={`Open ${preview.url}`}
      className="flex min-w-0 flex-1 items-stretch gap-2.5 p-2 pr-8"
    >
      <Thumb preview={preview} />
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-0.5">
        <span
          className={`flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wide ${
            dark ? 'text-lime-accent' : 'text-brand-700'
          }`}
        >
          <Favicon preview={preview} dark={dark} />
          <span className="truncate">{preview.siteName || preview.domain}</span>
        </span>
        <span className={`line-clamp-2 text-xs font-bold leading-snug ${dark ? 'text-white' : 'text-ink'}`}>
          {preview.title || preview.domain}
        </span>
        {preview.description && (
          <span
            className={`line-clamp-2 text-[10px] leading-snug ${
              dark ? 'text-white/65' : 'text-muted'
            }`}
          >
            {preview.description}
          </span>
        )}
        <span
          className={`mt-0.5 inline-flex items-center gap-1 text-[9px] font-semibold ${
            dark ? 'text-white/60' : 'text-muted'
          }`}
        >
          <ExternalLink size={10} aria-hidden="true" /> {preview.domain}
        </span>
      </span>
    </a>
    {onDismiss && (
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onDismiss();
        }}
        aria-label="Remove link preview"
        title="Remove link preview"
        className={`absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border ${
          dark
            ? 'border-white/20 bg-brand-900/60 text-white hover:bg-brand-900'
            : 'border-line bg-white/90 text-muted hover:text-ink'
        }`}
      >
        <X size={12} aria-hidden="true" />
      </button>
    )}
  </div>
);

export const LinkPreviewSkeleton = ({
  onDismiss,
  className = '',
}: {
  onDismiss?: () => void;
  className?: string;
}) => (
  <div
    className={`relative flex w-full max-w-[420px] items-stretch gap-2.5 overflow-hidden rounded-2xl border border-line bg-white p-2 ${className}`}
    aria-label="Loading link preview"
  >
    <div className="lw-shimmer h-16 w-20 shrink-0 rounded-lg sm:w-24" />
    <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
      <div className="lw-shimmer h-2.5 w-20 rounded-full" />
      <div className="lw-shimmer h-3.5 w-4/5 rounded-full" />
      <div className="lw-shimmer h-2.5 w-3/5 rounded-full" />
    </div>
    {onDismiss && (
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Remove link preview"
        className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-white text-muted hover:text-ink"
      >
        <X size={12} aria-hidden="true" />
      </button>
    )}
  </div>
);
