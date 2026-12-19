import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, LogOut, Search, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Pill } from '@/components/dashboard/DashboardUI';
import { apiGet, apiPatch, apiPost } from '@/lib/api';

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

export const OwnerAccountsPage = () => {
  const qc = useQueryClient();
  const [userSearch, setUserSearch] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const users = useQuery({
    queryKey: ['owner-users', userQuery, roleFilter, statusFilter],
    queryFn: async () =>
      (
        await apiGet<OwnerUser[]>('/owner/users', {
          search: userQuery || undefined,
          role: roleFilter === 'ALL' ? undefined : roleFilter,
          status: statusFilter === 'all' ? undefined : statusFilter,
        })
      ).data,
    retry: false,
  });

  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['owner-users'] }),
      qc.invalidateQueries({ queryKey: ['owner-overview'] }),
    ]);
  };

  const setUserActive = async (target: OwnerUser, active: boolean) => {
    if (target.protected) return;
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
    setNotice(null);
    try {
      await apiPatch(`/owner/users/${target.id}/status`, { active });
      setNotice(`${active ? 'Re-enabled' : 'Disabled'} ${target.name} (${target.email}).`);
      await refresh();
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
    setNotice(null);
    try {
      const response = await apiPost<{ sessionsRevoked: number }>(`/owner/users/${target.id}/revoke-sessions`, {});
      setNotice(`${response.data.sessionsRevoked} session(s) revoked for ${target.email}.`);
      await refresh();
    } catch (err: any) {
      setActionError(err?.message ?? 'Could not revoke sessions.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">People</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Account control</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Disable or re-enable any admin, teacher, member, student or parent account; force sign-out active sessions. Owner accounts are protected.
        </p>
      </div>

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

      <Card>
        <CardHead title="All accounts" sub="Search, filter and take immediate action." />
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
            {ROLES.map((role) => (
              <option key={role} value={role}>{role === 'ALL' ? 'All roles' : role}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status" className={`${inputClass} sm:w-auto`}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">
            Search
          </button>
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
    </div>
  );
};
