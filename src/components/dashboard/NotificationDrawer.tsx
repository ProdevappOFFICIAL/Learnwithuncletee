import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Info,
  Megaphone,
  Pin,
  ShieldAlert,
  Trash2,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useAuth, type SessionUser } from '@/context/AuthContext';
import { apiGet, apiPost } from '@/lib/api';

export interface FeedItem {
  id: string;
  kind: string;
  /** Persistent notifications: GENERAL or FEE. */
  notificationKind?: string;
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
}

export const notificationFeedKey = (userId?: string) => ['dashboard-notifications', userId ?? 'guest'] as const;

/** Shared feed query for the topbar badge + notification drawer. */
export const useNotificationFeed = (user: SessionUser | null) =>
  useQuery({
    queryKey: notificationFeedKey(user?.id),
    queryFn: async () => (await apiGet<FeedItem[]>('/dashboard/notifications')).data,
    enabled: Boolean(user),
    refetchInterval: 30_000,
    retry: false,
  });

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

const ownerTypeMeta = (type?: string) => {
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

const formatWhen = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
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
  const feed = useNotificationFeed(user);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!open) return;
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

  const items = feed.data ?? [];
  const seen = new Set(user ? readSeen(user.id) : []);
  const hasUnreadPersistent = items.some((item) => item.persistent && !item.read);

  const close = () => {
    if (user) markSeen(user.id, items.filter((i) => !i.persistent).map((i) => i.id));
    onClose();
    onChanged?.();
  };

  const go = async (item: FeedItem) => {
    setError(null);
    if (item.persistent && item.notificationId) {
      if (!item.read) {
        try {
          await apiPost(`/notifications/${item.notificationId}/read`, {});
          qc.setQueryData<FeedItem[]>(notificationFeedKey(user?.id), (old) =>
            old?.map((row) => (row.notificationId === item.notificationId ? { ...row, read: true } : row)),
          );
        } catch (e: any) {
          setError(e?.message ?? 'Could not mark notification as read.');
        }
      }
    } else if (user) {
      markSeen(user.id, [item.id]);
      setTick((t) => t + 1);
      onChanged?.();
    }
    if (item.to) {
      onClose();
      navigate(item.to);
    }
  };

  const dismiss = async (item: FeedItem) => {
    if (!item.persistent || !item.notificationId) return;
    setBusyId(item.notificationId);
    setError(null);
    try {
      await apiPost(`/notifications/${item.notificationId}/dismiss`, {});
      qc.setQueryData<FeedItem[]>(notificationFeedKey(user?.id), (old) =>
        old?.filter((row) => row.notificationId !== item.notificationId),
      );
      onChanged?.();
    } catch (e: any) {
      setError(e?.message ?? 'Could not dismiss notification.');
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    if (!user) return;
    setError(null);
    try {
      await apiPost('/notifications/read-all', {});
      markSeen(user.id, items.filter((i) => !i.persistent).map((i) => i.id));
      qc.setQueryData<FeedItem[]>(notificationFeedKey(user.id), (old) =>
        old?.map((row) => (row.persistent ? { ...row, read: true } : row)),
      );
      setTick((t) => t + 1);
      onChanged?.();
    } catch (e: any) {
      setError(e?.message ?? 'Could not mark notifications as read.');
    }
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
        className={`absolute inset-y-0 right-0 flex w-96 max-w-[92vw] flex-col bg-white shadow-xl transition-transform duration-200 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-extrabold">Notifications</h2>
            <p className="text-xs text-muted">{user ? `For ${user.user_name}` : 'Sign in to see yours'}</p>
          </div>
          <div className="flex items-center gap-2">
            {user && hasUnreadPersistent && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-2.5 text-[11px] font-bold text-brand-800 hover:bg-brand-50"
              >
                <CheckCheck size={14} aria-hidden="true" /> Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={close}
              aria-label="Close notifications"
              className="flex h-10 w-10 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {error && (
            <p role="alert" className="m-4 border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </p>
          )}
          {!user ? (
            <p className="px-5 py-8 text-center text-sm text-muted">Sign in to load your notifications.</p>
          ) : feed.isError && !feed.data ? (
            <p role="alert" className="m-5 border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              Could not load notifications
            </p>
          ) : feed.isPending ? (
            <div className="space-y-3 px-5 py-5" aria-label="Loading">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded bg-brand-50" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((item) => {
                const persistent = Boolean(item.persistent);
                const meta = ownerTypeMeta(item.type);
                const Icon = persistent ? meta.icon : kindIcon(item.kind);
                const unread = persistent ? !item.read : !seen.has(item.id) && item.kind !== 'info';
                return (
                  <li key={item.id} className={`flex items-start gap-1 px-2 ${item.pinned ? 'bg-brand-50/60' : ''}`}>
                    <button
                      type="button"
                      onClick={() => void go(item)}
                      className="flex min-w-0 flex-1 items-start gap-3 px-3 py-4 text-left hover:bg-brand-50"
                    >
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          persistent ? meta.tone : unread ? 'bg-brand-900 text-lime-accent' : 'bg-brand-50 text-muted'
                        }`}
                      >
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="min-w-0 truncate text-sm font-bold">{item.title}</span>
                          {item.pinned && (
                            <Pin size={11} className="shrink-0 text-brand-600" aria-label="Pinned" />
                          )}
                          {unread && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />
                          )}
                        </span>
                        <span className="mt-0.5 block whitespace-pre-line break-words text-xs leading-relaxed text-muted">
                          {item.detail}
                        </span>
                        {persistent && item.createdAt && (
                          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wide text-muted/70">
                            {formatWhen(item.createdAt)}
                          </span>
                        )}
                      </span>
                    </button>
                    {persistent && (
                      <button
                        type="button"
                        onClick={() => void dismiss(item)}
                        disabled={busyId === item.notificationId}
                        aria-label={`Dismiss ${item.title}`}
                        title="Dismiss"
                        className="mt-4 flex h-8 w-8 shrink-0 items-center justify-center rounded text-muted hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
};
