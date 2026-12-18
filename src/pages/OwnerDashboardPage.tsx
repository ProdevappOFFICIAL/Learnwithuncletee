import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  Clock,
  KeyRound,
  LogOut,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Pill, StatTile } from '@/components/dashboard/DashboardUI';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { useAuth } from '@/context/AuthContext';
import { apiGet, apiPatch, apiPost, apiPut } from '@/lib/api';
import { ROUTES } from '@/routes/paths';
import type { SitePreset, SiteStatus } from '@/lib/siteStatus';

interface OwnerOverview {
  totals: { total: number; active: number; suspended: number; activeSessions: number };
  roles: Array<{ role: string; total: number; active: number; suspended: number }>;
  siteStatus: SiteStatus;
  recentAudit: Array<{ id: string; action: string; description: string; createdAt: string; userId?: string | null }>;
}

interface OwnerUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  createdAt: string;
  img?: string | null;
  sessions: number;
  protected: boolean;
  profile?: { code?: string; detail?: string | null; graduatedAt?: string | null } | null;
}

interface SiteControlPreset {
  key: SitePreset;
  label: string;
  title: string;
  message: string;
  statusCode: number;
}

interface SiteControlData extends SiteStatus {
  saved: { shutdown: boolean; preset: SitePreset; title: string; message: string; statusCode: number };
  presets: SiteControlPreset[];
}

const ROLES = ['ALL', 'OWNER', 'ADMIN', 'TEACHER', 'MEMBER', 'STUDENT', 'PARENT'];
const roleTone: Record<string, 'amber' | 'emerald' | 'sky' | 'violet' | 'ink' | 'rose'> = {
  OWNER: 'violet',
  ADMIN: 'emerald',
  TEACHER: 'sky',
  MEMBER: 'amber',
  STUDENT: 'ink',
  PARENT: 'rose',
};
const inputClass =
  'min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';
const fieldClass =
  'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const OwnerDashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const overview = useQuery({
    queryKey: ['owner-overview'],
    queryFn: async () => (await apiGet<OwnerOverview>('/owner/overview')).data,
    refetchInterval: 30_000,
    retry: false,
  });

  // ── Account control ────────────────────────────────────────────────────────
  const [userSearch, setUserSearch] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all');

  const users = useQuery({
    queryKey: ['owner-users', userQuery, roleFilter, statusFilter],
    queryFn: async () =>
      (await apiGet<OwnerUser[]>('/owner/users', {
        search: userQuery || undefined,
        role: roleFilter === 'ALL' ? undefined : roleFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
      })).data,
    retry: false,
  });

  const refreshOwnerData = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['owner-overview'] }),
      qc.invalidateQueries({ queryKey: ['owner-users'] }),
      qc.invalidateQueries({ queryKey: ['owner-site-control'] }),
    ]);
  };

  const setUserActive = async (target: OwnerUser, active: boolean) => {
    if (target.protected) return;
    const verb = active ? 'Re-enable' : 'Disable';
    if (
      !window.confirm(
        active
          ? `Re-enable ${target.role} account ${target.email}? They will be able to sign in again.`
          : `Disable ${target.role} account ${target.email}? They will be signed out immediately and blocked from signing in.`,
      )
    ) {
      return;
    }
    setBusyId(target.id);
    setActionError(null);
    try {
      await apiPatch(`/owner/users/${target.id}/status`, { active });
      setNotice(`${verb}d ${target.name} (${target.email}).`);
      await refreshOwnerData();
    } catch (err: any) {
      setActionError(err?.message ?? 'Could not update this account.');
    } finally {
      setBusyId(null);
    }
  };

  const revokeSessions = async (target: OwnerUser) => {
    if (target.protected) return;
    if (!window.confirm(`Force sign-out all sessions for ${target.name} (${target.email})?`)) return;
    setBusyId(target.id);
    setActionError(null);
    try {
      const response = await apiPost<{ sessionsRevoked: number }>(`/owner/users/${target.id}/revoke-sessions`, {});
      setNotice(`${response.data.sessionsRevoked} session(s) revoked for ${target.email}.`);
      await refreshOwnerData();
    } catch (err: any) {
      setActionError(err?.message ?? 'Could not revoke sessions.');
    } finally {
      setBusyId(null);
    }
  };

  // ── Site control ───────────────────────────────────────────────────────────
  const siteControl = useQuery({
    queryKey: ['owner-site-control'],
    queryFn: async () => (await apiGet<SiteControlData>('/owner/site-control')).data,
    retry: false,
  });
  const [shutdown, setShutdown] = useState(false);
  const [preset, setPreset] = useState<SitePreset>('NONE');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [statusCode, setStatusCode] = useState('503');
  const [siteBusy, setSiteBusy] = useState(false);
  const siteInitialized = useRef(false);

  useEffect(() => {
    if (!siteControl.data || siteInitialized.current) return;
    const saved = siteControl.data.saved;
    siteInitialized.current = true;
    setShutdown(saved.shutdown);
    setPreset(saved.preset || 'NONE');
    setTitle(saved.title || '');
    setMessage(saved.message || '');
    setStatusCode(String(saved.statusCode || 503));
  }, [siteControl.data]);

  const presets = siteControl.data?.presets ?? [];
  const presetByKey = useMemo(
    () => new Map(presets.map((item) => [item.key, item])),
    [presets],
  );

  const choosePreset = (next: SitePreset) => {
    setPreset(next);
    const details = presetByKey.get(next);
    if (details) {
      setTitle(details.title || '');
      setMessage(details.message || '');
      setStatusCode(String(details.statusCode || 503));
    }
    if (next === 'NONE') setShutdown(false);
    else if (!shutdown) setShutdown(true);
  };

  const saveSiteControl = async (event: React.FormEvent) => {
    event.preventDefault();
    const currentlyShutdown = Boolean(siteControl.data?.shutdown);
    if (shutdown && !currentlyShutdown) {
      if (
        !window.confirm(
          `Shut down the public website for everyone except the owner?\n\nMode: ${preset}\nVisitors will see: ${title || preset}\n\nOwner login (/prudy) and this console stay available.`,
        )
      ) {
        return;
      }
    }
    if (!shutdown && currentlyShutdown) {
      if (!window.confirm('Restore the public website for all visitors now?')) return;
    }
    setSiteBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      await apiPut('/owner/site-control', {
        shutdown,
        preset: shutdown ? preset : 'NONE',
        title,
        message,
        statusCode: preset === 'CUSTOM' ? Number(statusCode) : undefined,
      });
      siteInitialized.current = false;
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['owner-site-control'] }),
        qc.invalidateQueries({ queryKey: ['owner-overview'] }),
      ]);
      setNotice(
        shutdown
          ? `Website shut down — visitors now see the "${title || preset}" error page.`
          : 'Public website restored. Visitors can access the site again.',
      );
    } catch (err: any) {
      setActionError(err?.message ?? 'Could not update site control.');
    } finally {
      setSiteBusy(false);
    }
  };

  // ── Password change ────────────────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setPasswordBusy(true);
    try {
      await apiPost('/owner/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice('Owner password changed.');
    } catch (err: any) {
      setPasswordError(err?.message ?? 'Could not change password.');
    } finally {
      setPasswordBusy(false);
    }
  };

  const doLogout = async () => {
    await logout();
    navigate(ROUTES.ownerLogin, { replace: true });
  };

  const previewCode = preset === 'CUSTOM' ? Number(statusCode) || 503 : presetByKey.get(preset)?.statusCode || 503;
  const previewTitle = title || presetByKey.get(preset)?.title || 'Website unavailable';
  const previewMessage = message || presetByKey.get(preset)?.message || 'The website is temporarily unavailable.';

  return (
    <div className="min-h-screen bg-cream text-ink">
      <PageMetadata
        title="Owner Console"
        description="Owner-only control of the Learnwithuncletee platform."
        robots="noindex, nofollow"
      />

      <header className="border-b border-line bg-brand-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-accent text-brand-900">
              <ShieldCheck size={19} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-lime-accent">Owner Console</p>
              <h1 className="font-display text-lg font-extrabold">Learnwithuncletee · God Mode</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white/80 sm:inline">
              {user?.user_email}
            </span>
            <button
              type="button"
              onClick={() => void refreshOwnerData()}
              className="flex h-10 w-10 items-center justify-center rounded border border-white/20 text-white hover:bg-white/10"
              aria-label="Refresh owner data"
              title="Refresh"
            >
              <RefreshCw size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void doLogout()}
              className="inline-flex min-h-10 items-center gap-2 rounded border border-white/20 px-3 text-xs font-bold text-white hover:bg-white/10"
            >
              <LogOut size={14} aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {notice && (
          <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">
            {notice}
          </p>
        )}
        {actionError && (
          <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {actionError}
          </p>
        )}

        {overview.isPending ? (
          <LoadingSkeleton rows={4} />
        ) : overview.isError ? (
          <ErrorState message="Could not load owner overview" onRetry={() => overview.refetch()} />
        ) : overview.data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatTile label="Total accounts" value={overview.data.totals.total.toLocaleString()} hint="All roles" />
              <StatTile label="Active accounts" value={overview.data.totals.active.toLocaleString()} hint="Can sign in" />
              <StatTile label="Suspended" value={overview.data.totals.suspended.toLocaleString()} hint="Blocked accounts" />
              <StatTile label="Active sessions" value={overview.data.totals.activeSessions.toLocaleString()} hint="Signed-in devices" />
            </div>

            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Account overview</p>
                  <h2 className="mt-1 font-display text-base font-extrabold">Users by role</h2>
                </div>
                <Pill tone={overview.data.siteStatus.shutdown ? 'rose' : 'emerald'}>
                  {overview.data.siteStatus.shutdown
                    ? `SHUT DOWN · ${overview.data.siteStatus.preset}`
                    : 'WEBSITE ONLINE'}
                </Pill>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                {overview.data.roles.map((row) => (
                  <div key={row.role} className="rounded border border-line bg-cream px-3 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold">{row.role}</span>
                      <Pill tone={roleTone[row.role] ?? 'ink'}>{row.total}</Pill>
                    </div>
                    <p className="mt-2 text-[11px] text-muted">
                      {row.active} active · {row.suspended} suspended
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
              {/* Site kill switch */}
              <Card>
                <CardHead
                  title="Website kill switch"
                  sub="Shut down the public website with a custom error page. Only the owner can access /prudy and /owner while it is active."
                />
                {siteControl.isPending ? (
                  <div className="p-5"><LoadingSkeleton rows={4} /></div>
                ) : siteControl.isError ? (
                  <div className="p-5"><ErrorState message="Could not load site control" onRetry={() => siteControl.refetch()} /></div>
                ) : (
                  <form onSubmit={saveSiteControl} className="space-y-4 p-5">
                    <label className="flex cursor-pointer items-start gap-3 rounded border border-line bg-cream px-4 py-3">
                      <input
                        type="checkbox"
                        checked={shutdown}
                        onChange={(event) => setShutdown(event.target.checked)}
                        className="mt-1 h-4 w-4"
                      />
                      <span>
                        <span className="block text-sm font-bold text-ink">Shut down the public website</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          Blocks the website, APIs and all dashboards for admins, students, teachers, members and parents. Remains available: <code>/prudy</code>, <code>/owner</code> and owner actions.
                        </span>
                      </span>
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-sm font-semibold">
                        Error page preset
                        <select
                          value={preset}
                          onChange={(event) => choosePreset(event.target.value as SitePreset)}
                          className={fieldClass}
                        >
                          {presets.map((option) => (
                            <option key={option.key} value={option.key}>{option.label}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm font-semibold">
                        HTTP status code
                        <input
                          type="number"
                          min={400}
                          max={599}
                          value={preset === 'CUSTOM' ? statusCode : String(presetByKey.get(preset)?.statusCode || previewCode)}
                          onChange={(event) => setStatusCode(event.target.value)}
                          disabled={preset !== 'CUSTOM'}
                          className={`${fieldClass} disabled:bg-cream`}
                        />
                      </label>
                    </div>
                    <label className="block text-sm font-semibold">
                      Error page title
                      <input
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder={presetByKey.get(preset)?.title || 'Website unavailable'}
                        className={fieldClass}
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      Error page message
                      <textarea
                        rows={3}
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        placeholder={presetByKey.get(preset)?.message || 'The website is temporarily unavailable.'}
                        className="mt-2 w-full rounded border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                      />
                    </label>

                    <div className="rounded border border-line bg-[#06170e] px-4 py-5 text-center text-white">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Live preview</p>
                      <p className="mt-2 font-display text-4xl font-extrabold text-lime-accent">{previewCode}</p>
                      <p className="mt-1 text-sm font-extrabold">{previewTitle}</p>
                      <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-white/60">{previewMessage}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={siteBusy}
                        className={`inline-flex min-h-11 items-center rounded px-5 text-sm font-bold text-white disabled:opacity-60 ${
                          shutdown ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-500 hover:bg-brand-700'
                        }`}
                      >
                        <Power size={15} className="mr-2" aria-hidden="true" />
                        {siteBusy
                          ? 'Saving…'
                          : shutdown
                            ? siteControl.data?.saved.shutdown
                              ? 'Update shutdown page'
                              : 'Shut down website'
                            : siteControl.data?.saved.shutdown
                              ? 'Restore website'
                              : 'Save settings'}
                      </button>
                      {siteControl.data?.shutdown && (
                        <span className="text-xs font-bold text-rose-700">
                          Website is currently SHUT DOWN — visitors see “{siteControl.data.title}”.
                        </span>
                      )}
                    </div>
                  </form>
                )}
              </Card>

              {/* Password + audit */}
              <div className="space-y-6">
                <Card>
                  <CardHead title="Owner password" sub="Change the /prudy login password. The owner password is never shown to admins." />
                  <form onSubmit={changePassword} className="space-y-3 p-5">
                    {passwordError && (
                      <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs text-rose-800">{passwordError}</p>
                    )}
                    <label className="block text-sm font-semibold">
                      Current password
                      <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className={fieldClass} required autoComplete="current-password" />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-sm font-semibold">
                        New password
                        <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className={fieldClass} required minLength={8} autoComplete="new-password" />
                      </label>
                      <label className="block text-sm font-semibold">
                        Confirm new password
                        <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={fieldClass} required minLength={8} autoComplete="new-password" />
                      </label>
                    </div>
                    <button type="submit" disabled={passwordBusy} className="inline-flex min-h-11 items-center rounded bg-brand-900 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
                      <KeyRound size={14} className="mr-2" aria-hidden="true" />
                      {passwordBusy ? 'Updating…' : 'Change owner password'}
                    </button>
                  </form>
                </Card>

                <Card>
                  <CardHead title="Recent owner activity" sub="Latest audit events across the school." />
                  {overview.data.recentAudit.length === 0 ? (
                    <div className="p-5"><EmptyState message="No audit activity yet." /></div>
                  ) : (
                    <ul className="divide-y divide-line">
                      {overview.data.recentAudit.map((item) => (
                        <li key={item.id} className="px-5 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase text-brand-700">{item.action}</span>
                            <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                              <Clock size={10} aria-hidden="true" /> {new Date(item.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-ink">{item.description}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            </div>
          </>
        ) : null}

        {/* Account control */}
        <Card>
          <CardHead
            title="Account control"
            sub="Disable or re-enable any admin, teacher, member, student or parent account; force sign-out active sessions. Owner accounts are protected."
          />
          <form
            className="flex flex-wrap gap-2 border-b border-line px-5 py-4"
            onSubmit={(event) => {
              event.preventDefault();
              setUserQuery(userSearch.trim());
            }}
          >
            <div className="relative min-w-[200px] flex-1">
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={userSearch}
                onChange={(event) => setUserSearch(event.target.value)}
                placeholder="Search name or email…"
                aria-label="Search accounts"
                className={`${inputClass} pl-9`}
              />
            </div>
            <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Filter by role" className={`${inputClass} sm:w-auto`}>
              {ROLES.map((role) => <option key={role} value={role}>{role === 'ALL' ? 'All roles' : role}</option>)}
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status" className={`${inputClass} sm:w-auto`}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
            <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">Search</button>
            {(userSearch || userQuery || roleFilter !== 'ALL' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setUserSearch('');
                  setUserQuery('');
                  setRoleFilter('ALL');
                  setStatusFilter('all');
                }}
                className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
              >
                Reset
              </button>
            )}
          </form>

          {users.isPending ? (
            <div className="p-5"><LoadingSkeleton rows={5} /></div>
          ) : users.isError ? (
            <div className="p-5"><ErrorState message="Could not load accounts" onRetry={() => users.refetch()} /></div>
          ) : !users.data?.length ? (
            <div className="p-5"><EmptyState message="No accounts match your filters." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="bg-brand-50/60 text-[11px] uppercase tracking-widest text-brand-700">
                    <th className="border-b border-line px-4 py-3">Account</th>
                    <th className="border-b border-line px-4 py-3">Role</th>
                    <th className="border-b border-line px-4 py-3">Status</th>
                    <th className="border-b border-line px-4 py-3">Sessions</th>
                    <th className="border-b border-line px-4 py-3">Created</th>
                    <th className="border-b border-line px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.data.map((row) => {
                    const rowBusy = busyId === row.id;
                    return (
                      <tr key={row.id} className="hover:bg-cream/50">
                        <td className="border-b border-line px-4 py-3">
                          <p className="font-bold text-ink">{row.name}</p>
                          <p className="text-xs text-muted">{row.email}</p>
                        </td>
                        <td className="border-b border-line px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Pill tone={roleTone[row.role] ?? 'ink'}>{row.role}</Pill>
                            {row.profile?.detail && <span className="text-[11px] text-muted">{row.profile.detail}</span>}
                          </div>
                        </td>
                        <td className="border-b border-line px-4 py-3">
                          <Pill tone={row.active ? 'emerald' : 'rose'}>{row.active ? 'Active' : 'Suspended'}</Pill>
                        </td>
                        <td className="border-b border-line px-4 py-3 text-xs font-semibold text-muted">{row.sessions}</td>
                        <td className="border-b border-line px-4 py-3 text-xs text-muted">
                          {new Date(row.createdAt).toLocaleDateString()}
                        </td>
                        <td className="border-b border-line px-4 py-3">
                          {row.protected ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700">
                              <ShieldCheck size={13} aria-hidden="true" /> Protected owner
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={() => void setUserActive(row, !row.active)}
                                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-50 ${
                                  row.active
                                    ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                    : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                }`}
                              >
                                {row.active ? <Ban size={12} aria-hidden="true" /> : <UserCheck size={12} aria-hidden="true" />}
                                {row.active ? 'Disable' : 'Enable'}
                              </button>
                              <button
                                type="button"
                                disabled={rowBusy || row.sessions === 0}
                                onClick={() => void revokeSessions(row)}
                                className="inline-flex items-center gap-1 rounded border border-line px-2.5 py-1.5 text-[11px] font-bold text-muted hover:border-brand-400 hover:text-brand-700 disabled:opacity-40"
                              >
                                <LogOut size={12} aria-hidden="true" /> Force sign out
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="flex items-center gap-2 border-t border-line bg-brand-50/60 px-5 py-3 text-xs text-muted">
            <Users size={13} aria-hidden="true" />
            Disabling an account blocks sign-in immediately and revokes all active sessions. Owner accounts cannot be disabled.
          </p>
        </Card>
      </main>
    </div>
  );
};
