import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { BellRing } from 'lucide-react';

export interface FeeNoticeDesign {
  preset?: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  fontFamily?: string;
  fontSize?: number;
  headingSize?: number;
  radius?: number;
  width?: number;
  alignment?: 'left' | 'center';
  bannerUrl?: string | null;
  logoUrl?: string | null;
  buttonLabel?: string | null;
  buttonLink?: string | null;
  showIcon?: boolean;
  pinned?: boolean;
  /** Show this fee notice every time a student signs in (once per login). */
  showOnLogin?: boolean;
  /** Show only once per login session. */
  showOnce?: boolean;
  /** Force the popup open over a blurred, locked dashboard until the student visits the fees page. */
  forceOpen?: boolean;
}

export const DEFAULT_FEE_NOTICE_DESIGN: Required<FeeNoticeDesign> = {
  preset: 'emerald',
  accentColor: '#2f6b4f',
  backgroundColor: '#ffffff',
  textColor: '#1f2937',
  fontFamily: 'inherit',
  fontSize: 15,
  headingSize: 24,
  radius: 24,
  width: 440,
  alignment: 'left',
  bannerUrl: null,
  logoUrl: null,
  buttonLabel: 'View my fees',
  buttonLink: '/dashboard/student/transactions',
  showIcon: true,
  pinned: false,
  showOnLogin: true,
  showOnce: true,
  forceOpen: false,
};

export const FEE_NOTICE_PRESETS: Array<{ id: string; label: string; design: Partial<FeeNoticeDesign> }> = [
  {
    id: 'emerald',
    label: 'School Green',
    design: {
      accentColor: '#2f6b4f',
      backgroundColor: '#ffffff',
      textColor: '#1f2937',
      radius: 24,
      fontFamily: 'inherit',
      fontSize: 15,
      headingSize: 24,
    },
  },
  {
    id: 'gold',
    label: 'Gold Reminder',
    design: {
      accentColor: '#8a5a00',
      backgroundColor: '#fffaf0',
      textColor: '#3d2c12',
      radius: 18,
      fontFamily: 'Georgia, serif',
      fontSize: 15,
      headingSize: 26,
    },
  },
  {
    id: 'midnight',
    label: 'Midnight Notice',
    design: {
      accentColor: '#c7f06b',
      backgroundColor: '#0b2b20',
      textColor: '#f1f7f2',
      radius: 28,
      fontFamily: 'inherit',
      fontSize: 15,
      headingSize: 24,
    },
  },
  {
    id: 'sky',
    label: 'Simple Blue',
    design: {
      accentColor: '#1d4ed8',
      backgroundColor: '#eef5ff',
      textColor: '#152447',
      radius: 14,
      fontFamily: 'ui-rounded, system-ui, sans-serif',
      fontSize: 14,
      headingSize: 22,
    },
  },
];

export const RichNotificationContent = ({
  title,
  markdown,
  fallback,
  design,
  onAction,
  className = '',
}: {
  title: string;
  markdown?: string | null;
  fallback?: string;
  design?: FeeNoticeDesign | null;
  onAction?: () => void;
  className?: string;
}) => {
  const d: Required<FeeNoticeDesign> = {
    ...DEFAULT_FEE_NOTICE_DESIGN,
    ...(design ?? {}),
  };
  const content = markdown || fallback || '';
  const radius = Math.max(0, Math.min(48, Number(d.radius) || 0));
  const fontSize = Math.max(12, Math.min(28, Number(d.fontSize) || 15));
  const headingSize = Math.max(16, Math.min(42, Number(d.headingSize) || 24));
  const fontFamily =
    d.fontFamily === 'Georgia, serif'
      ? 'Georgia, Cambria, "Times New Roman", serif'
      : d.fontFamily === 'ui-rounded, system-ui, sans-serif'
        ? 'ui-rounded, "Segoe UI", system-ui, sans-serif'
        : 'inherit';
  const align = d.alignment === 'center' ? 'center' : 'left';

  const markdownComponents: any = {
    p: ({ children }: any) => <p style={{ margin: '0.55em 0', lineHeight: 1.65 }}>{children}</p>,
    h1: ({ children }: any) => (
      <h1 style={{ margin: '0.8em 0 0.35em', fontSize: '1.45em', fontWeight: 800, color: d.accentColor }}>
        {children}
      </h1>
    ),
    h2: ({ children }: any) => (
      <h2 style={{ margin: '0.75em 0 0.3em', fontSize: '1.25em', fontWeight: 800, color: d.accentColor }}>
        {children}
      </h2>
    ),
    h3: ({ children }: any) => (
      <h3 style={{ margin: '0.65em 0 0.25em', fontSize: '1.1em', fontWeight: 800, color: d.accentColor }}>
        {children}
      </h3>
    ),
    ul: ({ children }: any) => <ul style={{ margin: '0.55em 0', paddingLeft: '1.3em', listStyle: 'disc' }}>{children}</ul>,
    ol: ({ children }: any) => <ol style={{ margin: '0.55em 0', paddingLeft: '1.3em', listStyle: 'decimal' }}>{children}</ol>,
    li: ({ children }: any) => <li style={{ margin: '0.25em 0', lineHeight: 1.55 }}>{children}</li>,
    a: ({ children, href }: any) => (
      <a href={href} target="_blank" rel="noreferrer" style={{ color: d.accentColor, fontWeight: 700, textDecoration: 'underline' }}>
        {children}
      </a>
    ),
    blockquote: ({ children }: any) => (
      <blockquote
        style={{
          margin: '0.7em 0',
          padding: '0.35em 0.8em',
          borderLeft: `3px solid ${d.accentColor}`,
          background: 'rgba(0,0,0,0.04)',
          borderRadius: 6,
        }}
      >
        {children}
      </blockquote>
    ),
    img: ({ src, alt }: any) => (
      <img
        src={src}
        alt={alt ?? ''}
        style={{ display: 'block', maxWidth: '100%', maxHeight: 320, margin: '0.7em auto', borderRadius: Math.min(radius, 16), objectFit: 'cover' }}
      />
    ),
    table: ({ children }: any) => (
      <div style={{ overflowX: 'auto', margin: '0.7em 0' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92em' }}>{children}</table>
      </div>
    ),
    th: ({ children }: any) => (
      <th style={{ border: '1px solid rgba(0,0,0,0.15)', padding: '0.4em 0.55em', textAlign: align, fontWeight: 800 }}>
        {children}
      </th>
    ),
    td: ({ children }: any) => (
      <td style={{ border: '1px solid rgba(0,0,0,0.15)', padding: '0.4em 0.55em', textAlign: align }}>{children}</td>
    ),
    code: ({ children }: any) => (
      <code style={{ background: 'rgba(0,0,0,0.08)', borderRadius: 4, padding: '0.1em 0.3em', fontSize: '0.9em' }}>
        {children}
      </code>
    ),
  };

  return (
    <article
      className={`overflow-hidden border shadow-sm ${className}`}
      style={{
        width: '100%',
        maxWidth: Math.max(320, Math.min(640, Number(d.width) || 440)),
        background: d.backgroundColor,
        color: d.textColor,
        borderRadius: radius,
        fontFamily,
        fontSize,
        textAlign: align,
        borderColor: 'rgba(0,0,0,0.08)',
      }}
    >
      {d.bannerUrl && (
        <img
          src={d.bannerUrl}
          alt=""
          style={{ display: 'block', width: '100%', maxHeight: 210, objectFit: 'cover' }}
        />
      )}
      <div style={{ padding: 22 }}>
        {d.logoUrl && (
          <img
            src={d.logoUrl}
            alt=""
            style={{
              display: 'block',
              height: 42,
              width: 42,
              borderRadius: 999,
              objectFit: 'cover',
              margin: align === 'center' ? '0 auto 12px' : '0 0 12px',
            }}
          />
        )}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: align === 'center' ? 'center' : 'flex-start',
            gap: 10,
          }}
        >
          {d.showIcon && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 38,
                height: 38,
                borderRadius: 999,
                background: d.accentColor,
                color: d.backgroundColor,
                flexShrink: 0,
              }}
            >
              <BellRing size={19} aria-hidden="true" />
            </span>
          )}
          <h2 style={{ margin: 0, fontSize: headingSize, lineHeight: 1.2, fontWeight: 800, color: d.accentColor }}>
            {title || 'Fee notification'}
          </h2>
        </div>
        <div style={{ marginTop: 14 }}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeSanitize]}
            components={markdownComponents}
          >
            {content}
          </ReactMarkdown>
        </div>
        {d.buttonLabel && (
          <div style={{ marginTop: 18, textAlign: align }}>
            {onAction ? (
              <button
                type="button"
                onClick={onAction}
                style={{
                  display: 'inline-flex',
                  minHeight: 42,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: Math.min(radius, 14),
                  background: d.accentColor,
                  color: '#ffffff',
                  padding: '0 18px',
                  fontSize: '0.92em',
                  fontWeight: 800,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                {d.buttonLabel}
              </button>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  minHeight: 42,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: Math.min(radius, 14),
                  background: d.accentColor,
                  color: '#ffffff',
                  padding: '0 18px',
                  fontSize: '0.92em',
                  fontWeight: 800,
                }}
              >
                {d.buttonLabel}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
