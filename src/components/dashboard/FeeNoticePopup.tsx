import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Lock, X } from 'lucide-react';
import { apiPost } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  notificationFeedKey,
  useNotificationFeed,
  type FeedItem,
  type NotificationFeedFilters,
  type NotificationFeedResponse,
} from './NotificationDrawer';

const FEE_NOTICE_FEED_FILTERS: NotificationFeedFilters = { category: 'FEE', limit: 20 };
import {
  DEFAULT_FEE_NOTICE_DESIGN,
  RichNotificationContent,
  type FeeNoticeDesign,
} from './RichNotificationContent';

const seenKey = (userId: string) => `lwu_fee_popup_seen_${userId}`;

const popupKey = (item: FeedItem) => `${item.notificationId ?? item.id}:${item.updatedAt ?? ''}`;

const readSeen = (userId: string): string[] => {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(seenKey(userId)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

const markSeen = (userId: string, id: string) => {
  try {
    const seen = new Set(readSeen(userId));
    seen.add(id);
    sessionStorage.setItem(seenKey(userId), JSON.stringify([...seen]));
  } catch {
    /* private mode */
  }
};

const designOf = (item: FeedItem): Required<FeeNoticeDesign> => ({
  ...DEFAULT_FEE_NOTICE_DESIGN,
  ...((item.design as Partial<FeeNoticeDesign> | null | undefined) ?? {}),
});

const actionLinkOf = (item: FeedItem, design: Required<FeeNoticeDesign>) =>
  design.buttonLink || item.to || '/dashboard/student/transactions';

/** True when the current route is the fee/transaction page that forced notices allow through. */
const isAllowedTargetPath = (item: FeedItem, design: Required<FeeNoticeDesign>, pathname: string) => {
  const link = actionLinkOf(item, design);
  if (!link.startsWith('/')) return false;
  const target = link.split('?')[0].replace(/\/+$/, '') || '/';
  return pathname === target || pathname.startsWith(`${target}/`);
};

/**
 * Shows the latest fee notice as a rich popup once per login.
 *
 * With `forceOpen` the notice becomes a non-dismissible modal over a blurred,
 * locked dashboard; only its primary button ("View fees") is active and takes
 * the student to the transactions page. The overlay is suppressed there so the
 * student can view/pay fees, and returns on other pages while still active.
 */
export const FeeNoticePopup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const feed = useNotificationFeed(user, FEE_NOTICE_FEED_FILTERS);
  const [active, setActive] = useState<FeedItem | null>(null);

  const activeDesign = useMemo(() => (active ? designOf(active) : null), [active]);
  const isForced = Boolean(active && activeDesign?.forceOpen);
  const onAllowedTarget = Boolean(
    active && activeDesign && isAllowedTargetPath(active, activeDesign, location.pathname),
  );
  const visible = Boolean(active && !(isForced && onAllowedTarget));

  useEffect(() => {
    if (!user) return;
    const items = (feed.data?.items ?? []).filter(
      (item) => item.persistent && item.notificationKind === 'FEE' && item.notificationId,
    );
    if (!items.length) {
      if (active?.design && designOf(active).forceOpen) setActive(null);
      return;
    }

    // Keep an open popup in sync with refetched notices (e.g. admin changed
    // settings or deactivated the notice while the popup was showing).
    if (active) {
      const latest = items.find((item) => item.notificationId === active.notificationId);
      if (activeDesign?.forceOpen) {
        if (!latest) {
          setActive(null);
          return;
        }
        if (latest.updatedAt !== active.updatedAt) {
          setActive(latest);
          return;
        }
        if (isForced && onAllowedTarget) return;
        if (isForced) return;
      } else {
        return;
      }
    }

    const forced = items.find((item) => {
      const design = designOf(item);
      if (!design.forceOpen) return false;
      return !isAllowedTargetPath(item, design, location.pathname);
    });
    if (forced) {
      if (active?.notificationId !== forced.notificationId) setActive(forced);
      return;
    }

    if (active) return;
    const seen = new Set(readSeen(user.id));
    const latestId = items[0]?.notificationId;
    const next = items.find((item) => {
      const design = designOf(item);
      if (design.forceOpen) return false;
      // showOnce: once dismissed/acknowledged it stays hidden for this login.
      // When unchecked, it keeps reappearing on reload until acted on.
      if (design.showOnce !== false && seen.has(popupKey(item))) return false;
      // Legacy mode: only unread notices appear.
      if (design.showOnLogin === false) return !item.read;
      // Show-on-login replay: only the newest active fee notice replays each
      // login; older read notices must not queue up behind it.
      if (!item.read) return true;
      return item.notificationId === latestId;
    });
    if (!next) return;
    const nextDesign = designOf(next);
    if (nextDesign.showOnce !== false) markSeen(user.id, popupKey(next));
    setActive(next);
  }, [user, feed.data, active, activeDesign, isForced, onAllowedTarget, location.pathname]);

  // Lock page scrolling while the popup is visible.
  useEffect(() => {
    if (!visible) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [visible]);

  const markRead = useCallback(
    async (item: FeedItem) => {
      if (!item.notificationId) return;
      try {
        await apiPost(`/notifications/${item.notificationId}/read`, {});
        qc.setQueryData<NotificationFeedResponse>(
          notificationFeedKey(user?.id, FEE_NOTICE_FEED_FILTERS),
          (old) =>
            old
              ? {
                  ...old,
                  unreadCount: Math.max(0, old.unreadCount - (item.read ? 0 : 1)),
                  items: old.items.map((row) =>
                    row.notificationId === item.notificationId ? { ...row, read: true } : row,
                  ),
                }
              : old,
        );
      } catch {
        /* popup still closes; notification stays in the drawer */
      }
    },
    [qc, user?.id],
  );

  const close = useCallback(async () => {
    if (!active || isForced) return;
    if (user) markSeen(user.id, popupKey(active));
    setActive(null);
    await markRead(active);
  }, [active, isForced, markRead, user]);

  // Escape closes regular popups only; forced notices require the primary button.
  useEffect(() => {
    if (!visible || isForced) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') void close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, isForced, close]);

  if (!user || !active || !activeDesign || !visible) return null;
  const item = active;
  const design = activeDesign;

  const act = async () => {
    const link = actionLinkOf(item, design);
    markSeen(user.id, popupKey(item));
    setActive(null);
    await markRead(item);
    if (/^https?:\/\//i.test(link)) window.open(link, '_blank', 'noopener,noreferrer');
    else navigate(link, { replace: isForced });
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden p-4 ${
        isForced
          ? 'bg-brand-900/70 backdrop-blur-md'
          : 'overflow-y-auto bg-brand-900/60'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      {isForced ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center text-white/80">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-white/10">
            <Lock size={26} aria-hidden="true" />
          </span>
          <p className="max-w-md text-sm font-semibold leading-relaxed">
            Your dashboard is locked until you view your fee notice and open the fees page.
          </p>
        </div>
      ) : (
        <button
          type="button"
          aria-label="Close fee notification"
          onClick={() => void close()}
          className="absolute inset-0 cursor-default"
        />
      )}

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col">
        {isForced ? (
          <div className="mb-2 flex items-center justify-center gap-2 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <Lock size={16} aria-hidden="true" />
            </span>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-white/90">
              Fee notice · Dashboard locked
            </span>
          </div>
        ) : (
          <div className="mb-2 flex justify-end">
            <button
              type="button"
              onClick={() => void close()}
              aria-label="Close fee notification"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-brand-800 shadow-lg hover:bg-brand-50"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-2xl">
          <RichNotificationContent
            title={item.title}
            markdown={item.contentMarkdown}
            fallback={item.detail}
            design={{
              ...design,
              buttonLabel: design.buttonLabel || (isForced ? 'View fees' : null),
            }}
            onAction={act}
          />
        </div>
      </div>
    </div>
  );
};
