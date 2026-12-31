import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, Loader2, Search, X } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';

export const inputCls =
  'mt-1 min-h-11 w-full rounded-xl border border-line bg-[#f7faf8] px-3.5 text-sm text-ink outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-[#d9fdd3]';
export const textareaCls =
  'mt-1 w-full rounded-xl border border-line bg-[#f7faf8] px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-[#d9fdd3]';
export const btnPrimary =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-50';
export const btnLime =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-lime-300 px-4 text-xs font-extrabold text-emerald-950 transition hover:bg-lime-200 disabled:opacity-50';
export const btnGhost =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-extrabold text-emerald-800 transition hover:border-emerald-400 disabled:opacity-50';
export const btnDanger =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 text-xs font-extrabold text-rose-700 transition hover:border-rose-400 disabled:opacity-50';

export const inputBase =
  'w-full rounded-xl border border-line bg-[#f7faf8] px-3.5 text-sm text-ink outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-[#d9fdd3]';

export const PageHeader = ({
  eyebrow = 'Elearn console',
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
      <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">{eyebrow}</p>
      <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[1.7rem]">
        {title}
      </h1>
      {description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>}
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
  <section className={`rounded-2xl border border-line bg-white ${className}`}>
    {(title || action) && (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          {title && <h2 className="text-sm font-extrabold text-ink">{title}</h2>}
          {subtitle && <p className="mt-0.5 text-[11px] text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
    )}
    <div className="p-4 sm:p-5">{children}</div>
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
  <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={label}>
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="tab"
        aria-selected={value === option.value}
        onClick={() => onChange(option.value)}
        className={`min-h-9 rounded-full px-3.5 text-xs font-extrabold transition ${
          value === option.value
            ? 'bg-emerald-900 text-white'
            : 'border border-line bg-white text-muted hover:border-emerald-300 hover:text-emerald-800'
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
      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
      aria-hidden="true"
    />
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="min-h-10 w-full rounded-full border border-line bg-white pl-9 pr-4 text-sm outline-none focus:border-emerald-500"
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
  <label className={`block text-[11px] font-extrabold text-ink ${className}`}>
    {label}
    {children}
    {hint && <span className="mt-1 block text-[10px] font-semibold text-muted">{hint}</span>}
  </label>
);

export const StatusPill = ({ status }: { status?: string | null }) => {
  const raw = String(status ?? '').toUpperCase();
  const tone =
    raw === 'ACTIVE' || raw === 'PUBLISHED' || raw === 'ANSWERED'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : raw === 'PENDING' || raw === 'DRAFT' || raw === 'OPEN'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : raw === 'SUSPENDED' || raw === 'HIDDEN'
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-line bg-cream text-muted';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${tone}`}
    >
      {raw ? raw.charAt(0) + raw.slice(1).toLowerCase() : '—'}
    </span>
  );
};

export const ErrorBanner = ({ message }: { message?: string | null }) =>
  message ? (
    <p
      role="alert"
      className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
    >
      <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {message}
    </p>
  ) : null;

export const LoadingBlock = ({ label = 'Loading…' }: { label?: string }) => (
  <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 py-10 text-xs font-semibold text-muted">
    <Loader2 size={15} className="animate-spin" aria-hidden="true" /> {label}
  </div>
);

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
    <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className="absolute inset-0 bg-emerald-950/45 backdrop-blur-[2px]"
      />
      <aside
        className={`relative mt-auto flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-white shadow-2xl sm:mt-0 sm:h-full sm:max-h-none sm:rounded-none sm:rounded-l-3xl ${
          wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'
        }`}
      >
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:border-emerald-300 hover:text-emerald-800"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-[#fbfdfc] px-5 py-3.5 sm:px-6">
            {footer}
          </footer>
        )}
      </aside>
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
  <div className="mt-1.5 flex flex-wrap gap-1.5">
    {classes.length === 0 && <span className="text-[10px] font-semibold text-muted">No classes yet.</span>}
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
          className={`min-h-8 rounded-full border px-3 text-[11px] font-extrabold transition ${
            active
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-line bg-white text-muted hover:border-emerald-300 hover:text-emerald-800'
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
