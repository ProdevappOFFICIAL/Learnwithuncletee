import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { apiPost } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  notificationFeedKey,
  useNotificationFeed,
  type FeedItem,
} from './NotificationDrawer';
import { RichNotificationContent } from './RichNotificationContent';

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

/** Shows the latest unseen rich fee notice as a styled popup once per login. */
export const FeeNoticePopup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const feed = useNotificationFeed(user);
  const [active, setActive] = useState<FeedItem | null>(null);

  useEffect(() => {
    if (!user || active) return;
    const items = feed.data ?? [];
    const seen = new Set(readSeen(user.id));
    const next = items.find(
      (item) =>
        item.persistent &&
        item.notificationKind === 'FEE' &&
        !item.read &&
        item.notificationId &&
        !seen.has(popupKey(item)),
    );
    if (!next) return;
    markSeen(user.id, popupKey(next));
    setActive(next);
  }, [user, feed.data, active]);

  const markRead = async (item: FeedItem) => {
    if (!item.notificationId) return;
    try {
      await apiPost(`/notifications/${item.notificationId}/read`, {});
      qc.setQueryData<FeedItem[]>(notificationFeedKey(user?.id), (old) =>
        old?.map((row) =>
          row.notificationId === item.notificationId ? { ...row, read: true } : row,
        ),
      );
    } catch {
      /* popup still closes; notification stays in the drawer */
    }
  };

  if (!user || !active) return null;
  const item = active;
  const close = async () => {
    setActive(null);
    await markRead(item);
  };
  const act = async () => {
    const link = item.design?.buttonLink || item.to || '/dashboard/student/transactions';
    setActive(null);
    await markRead(item);
    if (/^https?:\/\//i.test(link)) window.open(link, '_blank', 'noopener,noreferrer');
    else navigate(link);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-brand-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      <button
        type="button"
        aria-label="Close fee notification"
        onClick={() => void close()}
        className="absolute inset-0"
      />
      <div className="relative z-10 w-full max-w-xl">
        <button
          type="button"
          onClick={() => void close()}
          aria-label="Close fee notification"
          className="absolute -right-2 -top-2 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-brand-800 shadow-lg hover:bg-brand-50"
        >
          <X size={18} aria-hidden="true" />
        </button>
        <RichNotificationContent
          title={item.title}
          markdown={item.contentMarkdown}
          fallback={item.detail}
          design={item.design}
          onAction={act}
        />
      </div>
    </div>
  );
};
