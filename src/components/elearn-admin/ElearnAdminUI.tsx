import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, Search, X } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ELEARN_ICON_OPTIONS, ElearnIcon } from '@/elearning/icons';

/**
 * Elearn admin primitives styled with the same design language as the school
 * admin pages: flat square cards, brand green actions, square inputs, muted
 * uppercase labels and the school modal layout.
 */

export const inputBase =
  'w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500';

export const inputCls =
  'mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-medium text-ink outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500';

export const textareaCls =
  'mt-1.5 w-full rounded border border-line bg-white px-3 py-2.5 text-sm font-medium text-ink outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500';

export const btnPrimary =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded bg-brand-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-60';

export const btnLime =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded border border-line bg-lime-accent px-4 py-2 text-sm font-bold text-brand-900 transition hover:bg-white disabled:opacity-60';

export const btnGhost =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded border border-line bg-white px-4 py-2 text-sm font-bold text-ink transition hover:border-brand-500 hover:text-brand-700 disabled:opacity-50';

export const btnDanger =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 transition hover:border-rose-400 disabled:opacity-50';

export const PageHeader = ({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0 max-w-2xl">
      {eyebrow && (
        <p className="inline-flex items-center border-l-2 border-brand-500 pl-3 text-xs font-bold uppercase tracking-widest text-brand-700">
          {eyebrow}
        </p>
      )}
      <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
        {title}
      </h1>
      {description && <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
  </div>
);

export const SectionCard = ({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <section className={`border border-line bg-white ${className}`}>
    {(title || action) && (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          {title && <h2 className="font-display text-base font-extrabold text-ink">{title}</h2>}
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
    )}
    <div className="p-5">{children}</div>
  </section>
);

export const FilterTabs = <T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  label?: string;
}) => (
  <div className="flex flex-wrap gap-2" role="tablist" aria-label={label}>
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="tab"
        aria-selected={value === option.value}
        onClick={() => onChange(option.value)}
        className={`min-h-10 rounded px-3.5 py-2 text-xs font-bold transition ${
          value === option.value
            ? 'bg-brand-900 text-white'
            : 'border border-line bg-white text-muted hover:border-brand-500 hover:text-brand-700'
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export const SearchField = ({
  value,
  onChange,
  placeholder = 'Search…',
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) => (
  <label className={`relative block min-w-0 ${className}`}>
    <Search
      size={15}
      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
      aria-hidden="true"
    />
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="min-h-10 w-full rounded border border-line bg-white pl-9 pr-3 text-sm font-medium outline-none focus:border-brand-500"
    />
  </label>
);

export const Field = ({
  label,
  hint,
  children,
  className = '',
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) => (
  <label className={`block text-xs font-bold text-ink ${className}`}>
    {label}
    {children}
    {hint && <span className="mt-1 block text-[11px] font-normal text-muted">{hint}</span>}
  </label>
);

/** Real icon picker (Lucide keys) used by admin content forms instead of emojis. */
export const IconSelect = ({
  value,
  onChange,
  className = '',
}: {
  value: string;
  onChange: (next: string) => void;
  className?: string;
}) => (
  <div className={`flex items-center gap-2 ${className}`}>
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-line bg-brand-50 text-brand-700">
      <ElearnIcon name={value} size={18} />
    </span>
    <select value={value} onChange={(event) => onChange(event.target.value)} className={inputCls}>
      {ELEARN_ICON_OPTIONS.map((option) => (
        <option key={option.key} value={option.key}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
);

export const StatusPill = ({ status }: { status?: string | null }) => {
  const raw = String(status ?? '').toUpperCase();
  const tone =
    raw === 'ACTIVE' || raw === 'PUBLISHED' || raw === 'ANSWERED'
      ? 'border-brand-200 bg-brand-100 text-brand-800'
      : raw === 'PENDING' || raw === 'DRAFT' || raw === 'OPEN'
        ? 'border-amber-200 bg-amber-100 text-amber-800'
        : raw === 'SUSPENDED' || raw === 'HIDDEN'
          ? 'border-rose-200 bg-rose-100 text-rose-800'
          : 'border-line bg-cream text-muted';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${tone}`}
    >
      {raw ? raw.charAt(0) + raw.slice(1).toLowerCase() : '—'}
    </span>
  );
};

export const ErrorBanner = ({ message }: { message?: string | null }) =>
  message ? (
    <p
      role="alert"
      className="mb-4 flex items-start gap-2 border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
    >
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {message}
    </p>
  ) : null;

export const LoadingBlock = ({ label = 'Loading…' }: { label?: string }) => (
  <div className="space-y-3" role="status" aria-label={label}>
    {Array.from({ length: 4 }).map((_, index) => (
      <div key={index} className="lw-shimmer h-12 rounded" />
    ))}
    <span className="sr-only">{label}</span>
  </div>
);

/** Centred modal matching the school DashboardUI Modal styling. */
export const SlideOver = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-brand-900/60"
      />
      <div
        className={`relative flex max-h-[calc(100vh-2rem)] w-full flex-col border border-line bg-white shadow-xl ${
          wide ? 'max-w-4xl' : 'max-w-2xl'
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h3 className="font-display text-base font-extrabold text-ink">{title}</h3>
            {description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

/** Small data hook for staff console lists. */
export function useElearnStaffList<T = any>(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const queryKey = JSON.stringify(query ?? {});

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      const res = await elearnApi.get<T[]>('staff', path, query);
      setData(res.data ?? []);
      setError(null);
    } catch (err: any) {
      setError(err?.message ?? 'Could not load data.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, queryKey]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, loading, error, setError, reload };
}

export const ClassChecks = ({
  classes,
  value,
  onChange,
}: {
  classes: Array<{ slug: string; name: string }>;
  value: string[];
  onChange: (next: string[]) => void;
}) => (
  <div className="mt-1.5 flex flex-wrap gap-2">
    {classes.length === 0 && <span className="text-[11px] font-normal text-muted">No classes yet.</span>}
    {classes.map((cls) => {
      const active = value.includes(cls.slug);
      return (
        <button
          key={cls.slug}
          type="button"
          aria-pressed={active}
          onClick={() =>
            onChange(active ? value.filter((slug) => slug !== cls.slug) : [...value, cls.slug])
          }
          className={`min-h-9 rounded border px-3 py-1.5 text-xs font-bold transition ${
            active
              ? 'border-brand-500 bg-brand-500 text-white'
              : 'border-line bg-white text-muted hover:border-brand-400 hover:text-brand-700'
          }`}
        >
          {cls.name}
        </button>
      );
    })}
  </div>
);

export const splitLines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•]\s*/, '').trim())
    .filter(Boolean);

export const splitParagraphsInput = (value: string) =>
  value
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean);
