import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Clock, Pin, Search, Send, Trash2 } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Pill } from '@/components/dashboard/DashboardUI';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';

interface OwnerNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  audienceType: string;
  audienceMeta: { roles?: string[]; userIds?: string[]; classIds?: string[] } | null;
  pinned: boolean;
  active: boolean;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  status: 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'INACTIVE';
  counts: { recipients: number; read: number; dismissed: number };
}

interface OwnerUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

const NOTIFICATION_TYPES = ['INFO', 'SUCCESS', 'WARNING', 'CRITICAL', 'EVENT', 'SYSTEM'];
const TARGET_ROLES = ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT', 'MEMBER'];
const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Admins',
  TEACHER: 'Teachers',
  STUDENT: 'Students',
  PARENT: 'Parents',
  MEMBER: 'Members / Staff',
};
const TYPE_TONE: Record<string, 'sky' | 'emerald' | 'amber' | 'rose' | 'violet' | 'ink'> = {
  INFO: 'sky',
  SUCCESS: 'emerald',
  WARNING: 'amber',
  CRITICAL: 'rose',
  EVENT: 'violet',
  SYSTEM: 'ink',
};
const STATUS_TONE: Record<string, 'emerald' | 'sky' | 'ink' | 'rose'> = {
  ACTIVE: 'emerald',
  SCHEDULED: 'sky',
  EXPIRED: 'ink',
  INACTIVE: 'rose',
};

const inputClass =
  'mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';
const labelClass = 'block text-xs font-bold uppercase tracking-wide text-muted';

const formatWhen = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const OwnerNotificationsPage = () => {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('INFO');
  const [link, setLink] = useState('');
  const [pinned, setPinned] = useState(false);
  const [audienceType, setAudienceType] = useState<'ALL' | 'ROLE' | 'USER'>('ALL');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['ADMIN']);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [publishAt, setPublishAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const notifications = useQuery({
    queryKey: ['owner-notifications'],
    queryFn: async () => (await apiGet<OwnerNotification[]>('/owner/notifications')).data,
    retry: false,
  });
  const users = useQuery({
    queryKey: ['owner-users', 'all'],
    queryFn: async () => (await apiGet<OwnerUser[]>('/owner/users')).data,
    retry: false,
  });

  const selectableUsers = useMemo(
    () =>
      (users.data ?? [])
        .filter((u) => u.role !== 'OWNER')
        .sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name)),
    [users.data],
  );
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return selectableUsers.slice(0, 120);
    return selectableUsers
      .filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q),
      )
      .slice(0, 120);
  }, [selectableUsers, userSearch]);

  const toggleRole = (role: string) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  };
  const toggleUser = (id: string) => {
    setSelectedUserIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!title.trim()) {
      setError('Enter a notification title.');
      return;
    }
    if (!message.trim()) {
      setError('Enter a notification message.');
      return;
    }
    if (audienceType === 'ROLE' && selectedRoles.length === 0) {
      setError('Select at least one role.');
      return;
    }
    if (audienceType === 'USER' && selectedUserIds.length === 0) {
      setError('Select at least one account.');
      return;
    }
    let publishIso: string | undefined;
    let expiresIso: string | undefined;
    try {
      if (publishAt) publishIso = new Date(publishAt).toISOString();
      if (expiresAt) expiresIso = new Date(expiresAt).toISOString();
    } catch {
      setError('Enter valid schedule dates.');
      return;
    }
    setSending(true);
    try {
      await apiPost('/owner/notifications', {
        title: title.trim(),
        message: message.trim(),
        type,
        link: link.trim() || undefined,
        pinned,
        audienceType,
        audienceMeta:
          audienceType === 'ROLE'
            ? { roles: selectedRoles }
            : audienceType === 'USER'
              ? { userIds: selectedUserIds }
              : {},
        publishAt: publishIso,
        expiresAt: expiresIso,
      });
      const scheduled = publishIso && new Date(publishIso).getTime() > Date.now();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['owner-notifications'] }),
        qc.invalidateQueries({ queryKey: ['owner-overview'] }),
      ]);
      setNotice(scheduled ? 'Notification scheduled and queued for its audience.' : 'Notification sent to the dashboard drawer.');
      setTitle('');
      setMessage('');
      setLink('');
      setPinned(false);
      setPublishAt('');
      setExpiresAt('');
      setSelectedUserIds([]);
      setSelectedRoles(['ADMIN']);
      setAudienceType('ALL');
    } catch (err: any) {
      setError(err?.message ?? 'Could not send the notification.');
    } finally {
      setSending(false);
    }
  };

  const toggleActive = async (row: OwnerNotification) => {
    setBusyId(row.id);
    setError(null);
    setNotice(null);
    try {
      await apiPatch(`/owner/notifications/${row.id}`, { active: !row.active });
      await qc.invalidateQueries({ queryKey: ['owner-notifications'] });
      setNotice(`${row.active ? 'Deactivated' : 'Activated'} "${row.title}".`);
    } catch (err: any) {
      setError(err?.message ?? 'Could not update the notification.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (row: OwnerNotification) => {
    if (!window.confirm(`Delete notification "${row.title}"? Recipients will no longer see it.`)) return;
    setBusyId(row.id);
    setError(null);
    setNotice(null);
    try {
      await apiDelete(`/owner/notifications/${row.id}`);
      await qc.invalidateQueries({ queryKey: ['owner-notifications'] });
      setNotice('Notification deleted.');
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete the notification.');
    } finally {
      setBusyId(null);
    }
  };

  const audienceLabel = (row: OwnerNotification) => {
    if (row.audienceType === 'ALL') return 'Everyone';
    if (row.audienceType === 'ROLE') {
      const roles = row.audienceMeta?.roles ?? [];
      return roles.map((r) => ROLE_LABELS[r] ?? r).join(', ') || 'Roles';
    }
    if (row.audienceType === 'USER') {
      return `${row.audienceMeta?.userIds?.length ?? row.counts.recipients} selected account(s)`;
    }
    if (row.audienceType === 'CLASS') {
      return `${row.audienceMeta?.classIds?.length ?? 0} class(es)`;
    }
    return row.audienceType;
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">God Mode</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Notification center</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Push persistent notifications into any user's dashboard notification drawer. Target everyone, selected roles or individual accounts, schedule delivery, pin important notices and track read receipts.
        </p>
      </div>

      {notice && (
        <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.05fr_.95fr]">
        <Card>
          <CardHead title="Compose notification" sub="Appears instantly in the dashboard bell drawer for recipients." />
          <form onSubmit={submit} className="space-y-4 p-5">
            <label className={labelClass}>
              Title
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={140}
                required
                placeholder="e.g. Mid-term results released"
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Message
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={5}
                maxLength={4000}
                required
                placeholder="Write the full notification message…"
                className="mt-1.5 w-full rounded border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>
                Type
                <select value={type} onChange={(event) => setType(event.target.value)} className={inputClass}>
                  {NOTIFICATION_TYPES.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Action link (optional)
                <input
                  value={link}
                  onChange={(event) => setLink(event.target.value)}
                  placeholder="/dashboard/student/results"
                  className={inputClass}
                />
              </label>
            </div>

            <div>
              <p className={labelClass}>Audience</p>
              <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg border border-line bg-cream p-1">
                {([
                  ['ALL', 'Everyone'],
                  ['ROLE', 'Roles'],
                  ['USER', 'Specific accounts'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAudienceType(value)}
                    className={`min-h-10 rounded-md px-2 text-xs font-bold ${
                      audienceType === value ? 'bg-brand-900 text-white' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {audienceType === 'ROLE' && (
              <div className="flex flex-wrap gap-2">
                {TARGET_ROLES.map((role) => (
                  <label
                    key={role}
                    className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-xs font-bold ${
                      selectedRoles.includes(role)
                        ? 'border-brand-500 bg-brand-50 text-brand-800'
                        : 'border-line bg-white text-muted'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedRoles.includes(role)}
                      onChange={() => toggleRole(role)}
                      className="h-4 w-4"
                    />
                    {ROLE_LABELS[role] ?? role}
                  </label>
                ))}
              </div>
            )}

            {audienceType === 'USER' && (
              <div className="rounded border border-line">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-brand-50/60 px-3 py-2">
                  <span className="text-xs font-bold text-brand-800">
                    {selectedUserIds.length} selected
                  </span>
                  <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
                    <Search size={13} aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      value={userSearch}
                      onChange={(event) => setUserSearch(event.target.value)}
                      placeholder="Search name, email, role…"
                      aria-label="Search accounts for notification"
                      className="min-h-9 w-full rounded border border-line bg-white pl-8 pr-2 text-xs outline-none focus:border-brand-500"
                    />
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto p-1.5">
                  {users.isPending ? (
                    <p className="px-3 py-4 text-xs text-muted">Loading accounts…</p>
                  ) : filteredUsers.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-muted">No accounts match.</p>
                  ) : (
                    <ul className="space-y-0.5">
                      {filteredUsers.map((u) => (
                        <li key={u.id}>
                          <label className="flex cursor-pointer items-center gap-2.5 rounded px-2.5 py-2 text-xs hover:bg-brand-50/60">
                            <input
                              type="checkbox"
                              checked={selectedUserIds.includes(u.id)}
                              onChange={() => toggleUser(u.id)}
                              className="h-4 w-4 shrink-0"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-bold text-ink">{u.name}</span>
                              <span className="block truncate text-[11px] text-muted">{u.email}</span>
                            </span>
                            <span className="shrink-0 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">
                              {u.role}
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {selectedUserIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-line px-3 py-2">
                    {selectedUserIds.map((id) => {
                      const user = selectableUsers.find((u) => u.id === id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => toggleUser(id)}
                          className="rounded-full bg-brand-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-rose-700"
                          title="Remove"
                        >
                          {user?.name ?? id} ×
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>
                Publish time (optional)
                <input
                  type="datetime-local"
                  value={publishAt}
                  onChange={(event) => setPublishAt(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Expiry (optional)
                <input
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(event) => setExpiresAt(event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded border border-line bg-cream px-3 py-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(event) => setPinned(event.target.checked)}
                className="h-4 w-4"
              />
              <Pin size={14} aria-hidden="true" /> Pin to the top of the notification drawer
            </label>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded bg-brand-900 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              <Send size={15} aria-hidden="true" />
              {sending ? 'Sending…' : publishAt && new Date(publishAt).getTime() > Date.now() ? 'Schedule notification' : 'Send notification'}
            </button>
          </form>
        </Card>

        <Card className="h-fit">
          <CardHead title="How notifications appear" sub="Persistent notifications merge with automatic dashboard alerts." />
          <div className="space-y-4 p-5 text-sm leading-relaxed text-muted">
            <div className="rounded-lg border border-line bg-cream p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
                  <Bell size={16} aria-hidden="true" />
                </span>
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                    Mid-term results released <Pin size={11} aria-hidden="true" />
                  </p>
                  <p className="mt-0.5 text-xs text-muted">Results are now available on the Results page.</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-muted/70">Jun 12, 09:30</p>
                </div>
              </div>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-xs">
              <li>Recipients see a live badge on the dashboard bell and the notification inside the drawer.</li>
              <li>Opening a persistent notification marks it read; recipients can dismiss it from the drawer.</li>
              <li>Clicking a notification with an action link takes the recipient straight to that page.</li>
              <li>Scheduled notifications stay hidden until their publish time; expired or deactivated ones disappear automatically.</li>
              <li>Receipts show how many recipients read and dismissed each notification.</li>
              <li>All send, schedule, deactivate and delete actions are recorded in the owner audit trail.</li>
            </ul>
          </div>
        </Card>
      </div>

      <Card>
        <CardHead title="Notification history" sub="Everything sent by the owner, newest first." />
        {notifications.isPending ? (
          <div className="p-5"><LoadingSkeleton rows={4} /></div>
        ) : notifications.isError ? (
          <div className="p-5"><ErrorState message="Could not load notifications" onRetry={() => notifications.refetch()} /></div>
        ) : !notifications.data?.length ? (
          <div className="p-5"><EmptyState message="No owner notifications sent yet." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="bg-brand-50/60 text-[11px] uppercase tracking-widest text-brand-700">
                  <th className="border-b border-line px-4 py-3">Notification</th>
                  <th className="border-b border-line px-4 py-3">Audience</th>
                  <th className="border-b border-line px-4 py-3">Status</th>
                  <th className="border-b border-line px-4 py-3">Receipts</th>
                  <th className="border-b border-line px-4 py-3">Schedule</th>
                  <th className="border-b border-line px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {notifications.data.map((row) => (
                  <tr key={row.id} className="hover:bg-cream/50">
                    <td className="max-w-[320px] border-b border-line px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Pill tone={TYPE_TONE[row.type] ?? 'sky'}>{row.type}</Pill>
                        {row.pinned && <Pin size={11} aria-label="Pinned" className="text-brand-600" />}
                      </div>
                      <p className="mt-1 text-sm font-bold text-ink">{row.title}</p>
                      <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-xs leading-relaxed text-muted">{row.message}</p>
                      {row.link && <p className="mt-1 truncate font-mono text-[10px] text-brand-700">{row.link}</p>}
                    </td>
                    <td className="border-b border-line px-4 py-3 text-xs text-ink">{audienceLabel(row)}</td>
                    <td className="border-b border-line px-4 py-3">
                      <Pill tone={STATUS_TONE[row.status] ?? 'ink'}>{row.status}</Pill>
                    </td>
                    <td className="border-b border-line px-4 py-3 text-xs text-muted">
                      <p><span className="font-bold text-ink">{row.counts.read}</span> / {row.counts.recipients} read</p>
                      <p className="mt-0.5">{row.counts.dismissed} dismissed</p>
                    </td>
                    <td className="border-b border-line px-4 py-3 text-xs text-muted">
                      <p className="inline-flex items-center gap-1"><Clock size={11} aria-hidden="true" /> {formatWhen(row.publishAt ?? row.createdAt)}</p>
                      {row.expiresAt && <p className="mt-0.5">Expires {formatWhen(row.expiresAt)}</p>}
                    </td>
                    <td className="border-b border-line px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => void toggleActive(row)}
                          className="rounded border border-line px-2.5 py-1.5 text-[11px] font-bold text-brand-800 hover:bg-brand-50 disabled:opacity-50"
                        >
                          {row.active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => void remove(row)}
                          className="inline-flex items-center gap-1 rounded border border-rose-200 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 size={11} aria-hidden="true" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
