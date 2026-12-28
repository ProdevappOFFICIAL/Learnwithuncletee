import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileQuestion,
  GraduationCap,
  Info,
  Loader2,
  Mail,
  Megaphone,
  MonitorPlay,
  Pin,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth, type SessionUser } from '@/context/AuthContext';
import { apiGet, apiPost } from '@/lib/api';

export interface FeedItem {
  id: string;
  kind: string;
  /** Persistent notifications: GENERAL, FEE or ACTIVITY. */
  notificationKind?: string;
  category?: string;
  title: string;
  detail: string;
  contentMarkdown?: string | null;
  design?: any;
  feeFilter?: any;
  to: string;
  persistent?: boolean;
  type?: string;
  pinned?: boolean;
  read?: boolean;
  notificationId?: string;
  createdAt?: string;
  updatedAt?: string;
  derived?: boolean;
}

export interface NotificationFeedResponse {
  items: FeedItem[];
  unreadCount: number;
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface NotificationFeedFilters {
  q?: string;
  category?: string;
  type?: string;
  read?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export const notificationFeedKey = (userId?: string, filters?: NotificationFeedFilters) =>
  filters
    ? (['dashboard-notifications', userId ?? 'guest', 'filtered', filters] as const)
    : (['dashboard-notifications', userId ?? 'guest'] as const);

/** Shared feed query for the topbar badge + notification drawer. */
export const useNotificationFeed = (
  user: SessionUser | null,
  filters?: NotificationFeedFilters,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: notificationFeedKey(user?.id, filters),
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (filters) {
        for (const [key, value] of Object.entries(filters)) {
          if (value !== undefined && value !== null && String(value) !== '') {
            params[key] = String(value);
          }
        }
      }
      return (await apiGet<NotificationFeedResponse>('/dashboard/notifications', params)).data;
    },
    enabled: Boolean(user) && (options?.enabled ?? true),
    refetchInterval: options?.enabled === false ? false : 60_000,
    placeholderData: keepPreviousData,
    retry: false,
  });

export const NOTIFICATION_CATEGORY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All types' },
  { value: 'PAYMENT', label: 'Payments' },
  { value: 'ENQUIRY', label: 'Enquiries' },
  { value: 'RESULT', label: 'Results' },
  { value: 'SESSION', label: 'Sessions' },
  { value: 'QUESTION', label: 'Questions' },
  { value: 'ANNOUNCEMENT', label: 'Announcements' },
  { value: 'FEE', label: 'Fee notices' },
  { value: 'SYSTEM', label: 'System' },
];

const CATEGORY_LABELS: Record<string, string> = {
  PAYMENT: 'Payment',
  ENQUIRY: 'Enquiry',
  RESULT: 'Result',
  SESSION: 'Session',
  QUESTION: 'Question',
  ANNOUNCEMENT: 'Announcement',
  FEE: 'Fee notice',
  SYSTEM: 'System',
  GENERAL: 'General',
};

const categoryIcon = (category?: string) => {
  switch (String(category ?? '').toUpperCase()) {
    case 'PAYMENT':
      return CreditCard;
    case 'FEE':
      return Wallet;
    case 'ENQUIRY':
      return Mail;
    case 'RESULT':
      return GraduationCap;
    case 'SESSION':
      return MonitorPlay;
    case 'QUESTION':
      return FileQuestion;
    case 'ANNOUNCEMENT':
      return Megaphone;
    default:
      return Bell;
  }
};

const categoryTone = (category?: string, unread = false) => {
  if (unread) return 'bg-brand-900 text-lime-accent';
  switch (String(category ?? '').toUpperCase()) {
    case 'PAYMENT':
      return 'bg-emerald-100 text-emerald-800';
    case 'FEE':
      return 'bg-amber-100 text-amber-800';
    case 'ENQUIRY':
      return 'bg-sky-100 text-sky-800';
    case 'RESULT':
      return 'bg-violet-100 text-violet-800';
    case 'SESSION':
      return 'bg-cyan-100 text-cyan-800';
    case 'QUESTION':
      return 'bg-orange-100 text-orange-800';
    case 'ANNOUNCEMENT':
      return 'bg-brand-50 text-brand-800';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

const typeMeta = (type?: string) => {
  switch (String(type ?? '').toUpperCase()) {
    case 'SUCCESS':
      return { icon: CheckCircle2, tone: 'bg-emerald-100 text-emerald-800' };
    case 'WARNING':
      return { icon: AlertTriangle, tone: 'bg-amber-100 text-amber-800' };
    case 'CRITICAL':
      return { icon: ShieldAlert, tone: 'bg-rose-100 text-rose-800' };
    case 'EVENT':
      return { icon: Megaphone, tone: 'bg-sky-100 text-sky-800' };
    case 'SYSTEM':
      return { icon: Bell, tone: 'bg-violet-100 text-violet-800' };
    default:
      return { icon: Info, tone: 'bg-brand-50 text-brand-800' };
  }
};

const kindIcon = (kind: string) => {
  switch (kind) {
    case 'fees':
      return CreditCard;
    case 'assignments':
      return ClipboardList;
    case 'live':
      return Video;
    case 'grading':
      return GraduationCap;
    case 'approvals':
      return UserCheck;
    case 'promotion':
      return GraduationCap;
    default:
      return Info;
  }
};

const seenKey = (userId: string) => `lwu_notif_seen_${userId}`;

export const readSeen = (userId: string | undefined): string[] => {
  if (!userId) return [];
  try {
    return JSON.parse(localStorage.getItem(seenKey(userId)) ?? '[]') as string[];
  } catch {
    return [];
  }
};

export const markSeen = (userId: string | undefined, ids: string[]) => {
  if (!userId) return;
  try {
    const prev = new Set(readSeen(userId));
    ids.forEach((id) => prev.add(id));
    localStorage.setItem(seenKey(userId), JSON.stringify([...prev]));
  } catch {
    /* ignore */
  }
};

const localDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);

const endOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

const formatWhen = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const todayKey = localDateKey(now);
  const valueKey = localDateKey(date);
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (valueKey === todayKey) return `Today · ${time}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (valueKey === localDateKey(yesterday)) return `Yesterday · ${time}`;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const dayHeading = (value?: string) => {
  if (!value) return 'Earlier';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Earlier';
  const now = new Date();
  const key = localDateKey(date);
  if (key === localDateKey(now)) return 'Today';
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (key === localDateKey(yesterday)) return 'Yesterday';
  return date.toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
};

type DatePreset = 'all' | 'today' | 'yesterday' | '7d' | 'month' | 'custom';

const dateBounds = (
  preset: DatePreset,
  customDate: string,
): { from?: string; to?: string } => {
  const now = new Date();
  if (preset === 'today') {
    return { from: startOfDay(now).toISOString(), to: endOfDay(now).toISOString() };
  }
  if (preset === 'yesterday') {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return { from: startOfDay(day).toISOString(), to: endOfDay(day).toISOString() };
  }
  if (preset === '7d') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    return { from: startOfDay(start).toISOString(), to: endOfDay(now).toISOString() };
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: startOfDay(start).toISOString(), to: endOfDay(now).toISOString() };
  }
  if (preset === 'custom' && /^\d{4}-\d{2}-\d{2}$/.test(customDate)) {
    const [year, month, day] = customDate.split('-').map(Number);
    const exact = new Date(year, month - 1, day);
    if (!Number.isNaN(exact.getTime())) {
      return { from: startOfDay(exact).toISOString(), to: endOfDay(exact).toISOString() };
    }
  }
  return {};
};

export const NotificationDrawer = ({
  open,
  onClose,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [readFilter, setReadFilter] = useState('');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customDate, setCustomDate] = useState(() => localDateKey(new Date()));
  const [limit, setLimit] = useState(25);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const bounds = useMemo(
    () => dateBounds(datePreset, customDate),
    [datePreset, customDate],
  );

  const filters = useMemo<NotificationFeedFilters>(
    () => ({
      q: search || undefined,
      category: category || undefined,
      read: readFilter || undefined,
      from: bounds.from,
      to: bounds.to,
      page: 1,
      limit,
    }),
    [search, category, readFilter, bounds.from, bounds.to, limit],
  );

  const filterSignature = JSON.stringify({ search, category, readFilter, datePreset, customDate });
  useEffect(() => {
    setLimit(25);
    setSelected(new Set());
  }, [filterSignature]);

  const feed = useNotificationFeed(user, filters, { enabled: open && Boolean(user) });

  useEffect(() => {
    if (!open) {
      setSelected(new Set());
      return;
    }
    setError(null);
    void feed.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const items = feed.data?.items ?? [];
  const persistentItems = items.filter((item) => item.persistent && item.notificationId);
  const derivedItems = items.filter((item) => !item.persistent);
  const seen = new Set(user ? readSeen(user.id) : []);
  const derivedUnread = derivedItems.filter((item) => !seen.has(item.id) && item.kind !== 'info').length;
  const persistentUnread = feed.data?.unreadCount ?? 0;
  const hasUnreadAny = persistentUnread > 0 || derivedUnread > 0;
  const hasFilters = Boolean(search || category || readFilter || datePreset !== 'all');

  const groups = useMemo(() => {
    const list: Array<{ key: string; label: string; items: FeedItem[] }> = [];
    for (const item of persistentItems) {
      const date = item.createdAt ? new Date(item.createdAt) : new Date();
      const key = Number.isNaN(date.getTime()) ? 'earlier' : localDateKey(date);
      const existing = list.find((group) => group.key === key);
      if (existing) existing.items.push(item);
      else list.push({ key, label: dayHeading(item.createdAt), items: [item] });
    }
    return list;
  }, [persistentItems]);

  const invalidateAll = () => {
    if (user) void qc.invalidateQueries({ queryKey: ['dashboard-notifications', user.id] });
    onChanged?.();
  };

  const close = () => {
    if (user) markSeen(user.id, derivedItems.map((item) => item.id));
    onClose();
    onChanged?.();
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('');
    setReadFilter('');
    setDatePreset('all');
    setCustomDate(localDateKey(new Date()));
  };

  const go = async (item: FeedItem) => {
    setError(null);
    if (item.persistent && item.notificationId) {
      if (!item.read) {
        try {
          await apiPost(`/notifications/${item.notificationId}/read`, {});
          invalidateAll();
        } catch (e: any) {
          setError(e?.message ?? 'Could not mark notification as read.');
        }
      }
    } else if (user) {
      markSeen(user.id, [item.id]);
      setTick((value) => value + 1);
      onChanged?.();
    }
    if (item.to) {
      onClose();
      navigate(item.to);
    }
  };

  const dismiss = async (item: FeedItem) => {
    if (!item.persistent || !item.notificationId) return;
    setBusy(`dismiss:${item.notificationId}`);
    setError(null);
    try {
      await apiPost(`/notifications/${item.notificationId}/dismiss`, {});
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(item.notificationId!);
        return next;
      });
      invalidateAll();
    } catch (e: any) {
      setError(e?.message ?? 'Could not delete notification.');
    } finally {
      setBusy(null);
    }
  };

  const markAllRead = async () => {
    if (!user) return;
    setBusy('read-all');
    setError(null);
    try {
      await apiPost('/notifications/read-all', {});
      markSeen(user.id, derivedItems.map((item) => item.id));
      setTick((value) => value + 1);
      invalidateAll();
    } catch (e: any) {
      setError(e?.message ?? 'Could not mark notifications as read.');
    } finally {
      setBusy(null);
    }
  };

  const bulkMarkRead = async () => {
    const ids = [...selected];
    if (!ids.length) return;
    setBusy('bulk-read');
    setError(null);
    try {
      await apiPost('/notifications/read', { ids });
      setSelected(new Set());
      invalidateAll();
    } catch (e: any) {
      setError(e?.message ?? 'Could not mark selected notifications as read.');
    } finally {
      setBusy(null);
    }
  };

  const bulkDelete = async () => {
    const ids = [...selected];
    if (!ids.length) return;
    if (!window.confirm(`Delete ${ids.length} notification${ids.length === 1 ? '' : 's'}?`)) return;
    setBusy('bulk-delete');
    setError(null);
    try {
      await apiPost('/notifications/dismiss', { ids });
      setSelected(new Set());
      invalidateAll();
    } catch (e: any) {
      setError(e?.message ?? 'Could not delete selected notifications.');
    } finally {
      setBusy(null);
    }
  };

  const toggleSelected = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleSelected =
    persistentItems.length > 0 &&
    persistentItems.every((item) => selected.has(item.notificationId!));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(persistentItems.map((item) => item.notificationId!)));
    }
  };

  const renderRow = (item: FeedItem) => {
    const persistent = Boolean(item.persistent);
    const unread = persistent ? !item.read : !seen.has(item.id) && item.kind !== 'info';
    const categoryValue = String(item.category ?? '').toUpperCase();
    const meta = persistent
      ? { icon: categoryIcon(categoryValue), tone: categoryTone(categoryValue, unread), label: CATEGORY_LABELS[categoryValue] ?? categoryValue }
      : { icon: kindIcon(item.kind), tone: unread ? 'bg-brand-900 text-lime-accent' : 'bg-brand-50 text-muted', label: '' };
    const fallbackType = typeMeta(item.type);
    const Icon = persistent && unread ? meta.icon : persistent ? fallbackType.icon : meta.icon;
    const tone = persistent && !unread ? fallbackType.tone : meta.tone;
    const id = item.notificationId;
    const isChecked = Boolean(id && selected.has(id));
    const isBusy = busy !== null;

    return (
      <li
        key={item.id}
        className={`flex items-start gap-2 px-3 py-1 sm:px-4 ${item.pinned ? 'bg-brand-50/60' : ''}`}
      >
        {persistent && id && (
          <label className="mt-4 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              checked={isChecked}
              onChange={() => toggleSelected(id)}
              aria-label={`Select ${item.title}`}
              className="h-4 w-4 rounded border-line accent-brand-700"
            />
          </label>
        )}
        <div className="flex min-w-0 flex-1 items-start gap-3 py-3">
          <button
            type="button"
            onClick={() => void go(item)}
            className="flex min-w-0 flex-1 items-start gap-3 text-left"
          >
            <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone}`}>
              <Icon size={16} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="min-w-0 break-words text-sm font-bold text-ink">{item.title}</span>
                {item.pinned && <Pin size={11} className="shrink-0 text-brand-600" aria-label="Pinned" />}
                {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />}
                {persistent && meta.label && (
                  <span className="rounded-full border border-line bg-cream px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-muted">
                    {meta.label}
                  </span>
                )}
              </span>
              <span className="mt-0.5 line-clamp-3 block whitespace-pre-line break-words text-xs leading-relaxed text-muted">
                {item.detail}
              </span>
              {item.createdAt && (
                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wide text-muted/70">
                  {formatWhen(item.createdAt)}
                </span>
              )}
            </span>
          </button>
          <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
            {item.to && (
              <button
                type="button"
                onClick={() => void go(item)}
                className="inline-flex min-h-8 items-center gap-1 rounded border border-brand-200 bg-brand-50 px-2 py-1 text-[10px] font-extrabold text-brand-800 transition hover:border-brand-500 hover:bg-brand-100"
              >
                Open <ArrowUpRight size={11} aria-hidden="true" />
              </button>
            )}
            {persistent && id && (
              <button
                type="button"
                onClick={() => void dismiss(item)}
                disabled={isBusy}
                aria-label={`Delete ${item.title}`}
                title="Delete notification"
                className="flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
              >
                {busy === `dismiss:${id}` ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 size={14} aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div
        onClick={close}
        className={`absolute inset-0 bg-brand-900/60 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
        className={`absolute inset-y-0 right-0 flex w-full max-w-full flex-col bg-white shadow-xl transition-transform duration-200 sm:w-[480px] sm:max-w-[94vw] ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold">Notifications</h2>
            <p className="truncate text-xs text-muted">
              {user ? `For ${user.user_name}` : 'Sign in to see yours'}
              {feed.data ? ` · ${feed.data.total} stored` : ''}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {user && hasUnreadAny && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={busy !== null}
                className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-2.5 text-[11px] font-bold text-brand-800 hover:bg-brand-50 disabled:opacity-50"
              >
                {busy === 'read-all' ? (
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCheck size={14} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Mark all read</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void feed.refetch()}
              aria-label="Refresh notifications"
              title="Refresh"
              className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
            >
              <RefreshCw size={14} className={feed.isFetching ? 'animate-spin' : ''} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={close}
              aria-label="Close notifications"
              className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {user && (
          <div className="shrink-0 space-y-2 border-b border-line bg-cream/50 px-4 py-3 sm:px-5">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search notifications…"
                aria-label="Search notifications"
                className="min-h-10 w-full rounded border border-line bg-white pl-9 pr-8 text-sm outline-none placeholder:text-muted/70 focus:border-brand-500"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-ink"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="sr-only" htmlFor="notif-type-filter">Notification type</label>
              <select
                id="notif-type-filter"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="min-h-9 w-full rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
              >
                {NOTIFICATION_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor="notif-read-filter">Read status</label>
              <select
                id="notif-read-filter"
                value={readFilter}
                onChange={(event) => setReadFilter(event.target.value)}
                className="min-h-9 w-full rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
              >
                <option value="">All statuses</option>
                <option value="unread">Unread only</option>
                <option value="read">Read only</option>
              </select>
              <label className="sr-only" htmlFor="notif-date-filter">Date</label>
              <select
                id="notif-date-filter"
                value={datePreset}
                onChange={(event) => setDatePreset(event.target.value as DatePreset)}
                className="min-h-9 w-full rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
              >
                <option value="all">All dates</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="7d">Last 7 days</option>
                <option value="month">This month</option>
                <option value="custom">Pick a date…</option>
              </select>
              {datePreset === 'custom' && (
                <input
                  type="date"
                  value={customDate}
                  onChange={(event) => setCustomDate(event.target.value)}
                  aria-label="Exact notification date"
                  className="col-span-2 min-h-9 rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500 sm:col-span-3"
                />
              )}
            </div>
            {hasFilters && (
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-muted">
                  Showing {items.length} of {feed.data?.total ?? 0}
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-bold text-brand-700 underline-offset-2 hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}
            {persistentItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    className="h-3.5 w-3.5 rounded border-line accent-brand-700"
                  />
                  Select all
                </label>
                {selected.size > 0 && (
                  <>
                    <span className="text-[11px] text-muted">{selected.size} selected</span>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void bulkMarkRead()}
                      className="inline-flex items-center gap-1 rounded border border-line bg-white px-2 py-1 text-[10px] font-bold text-brand-800 hover:border-brand-500 disabled:opacity-50"
                    >
                      <Check size={11} aria-hidden="true" /> Mark read
                    </button>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void bulkDelete()}
                      className="inline-flex items-center gap-1 rounded border border-rose-200 bg-white px-2 py-1 text-[10px] font-bold text-rose-700 hover:border-rose-400 disabled:opacity-50"
                    >
                      {busy === 'bulk-delete' ? (
                        <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 size={11} aria-hidden="true" />
                      )}
                      Delete selected
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {error && (
            <p role="alert" className="m-4 border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </p>
          )}
          {!user ? (
            <p className="px-5 py-8 text-center text-sm text-muted">Sign in to load your notifications.</p>
          ) : feed.isError && !feed.data ? (
            <div className="m-5 border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <p>Could not load notifications.</p>
              <button
                type="button"
                onClick={() => void feed.refetch()}
                className="mt-2 font-bold underline"
              >
                Try again
              </button>
            </div>
          ) : feed.isPending && !feed.data ? (
            <div className="space-y-3 px-5 py-5" aria-label="Loading notifications">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="h-16 animate-pulse rounded bg-brand-50" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <Bell size={20} aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink">
                {hasFilters ? 'No notifications match these filters' : 'You are all caught up'}
              </p>
              <p className="mt-1 text-xs text-muted">
                {hasFilters
                  ? 'Try a different search, type or date range.'
                  : 'New payments, enquiries, results and sessions will appear here.'}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-3 text-xs font-bold text-brand-700 underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div>
              {derivedItems.length > 0 && (
                <section aria-label="Live school alerts">
                  <p className="sticky top-0 z-10 border-b border-line bg-white/95 px-4 py-2 text-[10px] font-extrabold uppercase tracking-widest text-brand-700 backdrop-blur sm:px-5">
                    Needs attention
                  </p>
                  <ul className="divide-y divide-line">{derivedItems.map(renderRow)}</ul>
                </section>
              )}
              {groups.map((group) => (
                <section key={group.key} aria-label={group.label}>
                  <p className="sticky top-0 z-10 border-b border-line bg-white/95 px-4 py-2 text-[10px] font-extrabold uppercase tracking-widest text-brand-700 backdrop-blur sm:px-5">
                    {group.label}
                  </p>
                  <ul className="divide-y divide-line">{group.items.map(renderRow)}</ul>
                </section>
              ))}
              {feed.data?.hasMore && (
                <div className="flex justify-center px-4 py-4">
                  <button
                    type="button"
                    onClick={() => setLimit((value) => Math.min(100, value + 25))}
                    disabled={feed.isFetching}
                    className="inline-flex min-h-10 items-center gap-2 rounded border border-line bg-white px-4 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:opacity-50"
                  >
                    {feed.isFetching && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
                    {feed.isFetching ? 'Loading…' : 'Load more notifications'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
