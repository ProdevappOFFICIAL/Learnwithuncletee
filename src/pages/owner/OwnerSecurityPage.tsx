import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import { Card, CardHead, StatTile } from '@/components/dashboard/DashboardUI';
import { useAuth } from '@/context/AuthContext';
import { apiGet, apiPost } from '@/lib/api';

interface OwnerOverview {
  totals: { total: number; active: number; suspended: number; activeSessions: number };
}

const fieldClass =
  'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const OwnerSecurityPage = () => {
  const { user } = useAuth();
  const overview = useQuery({
    queryKey: ['owner-overview'],
    queryFn: async () => (await apiGet<OwnerOverview>('/owner/overview')).data,
    retry: false,
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      await apiPost('/owner/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice('Owner password changed. Use the new password next time you sign in at /prudy.');
    } catch (err: any) {
      setError(err?.message ?? 'Could not change password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Owner</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Owner security</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Protect the owner account and review the platform's owner-only safeguards.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Owner account" value={user?.user_name ?? 'Owner'} hint={user?.user_email} />
        <StatTile label="Total accounts" value={overview.data ? overview.data.totals.total.toLocaleString() : '—'} hint="All roles" />
        <StatTile label="Active sessions" value={overview.data ? overview.data.totals.activeSessions.toLocaleString() : '—'} hint="Signed-in devices" />
        <StatTile label="Suspended" value={overview.data ? overview.data.totals.suspended.toLocaleString() : '—'} hint="Blocked accounts" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHead title="Change owner password" sub="Only the owner can change this password. It is never shown to admins or stored in plaintext." />
          <form onSubmit={changePassword} className="space-y-4 p-5">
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
            <label className="block text-sm font-semibold">
              Current password
              <input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className={fieldClass}
                required
                autoComplete="current-password"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                New password
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={fieldClass}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
              <label className="block text-sm font-semibold">
                Confirm new password
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={fieldClass}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-11 items-center rounded bg-brand-900 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              <KeyRound size={14} className="mr-2" aria-hidden="true" />
              {busy ? 'Updating…' : 'Change owner password'}
            </button>
          </form>
        </Card>

        <Card>
          <CardHead title="Protected by design" sub="Hard rules that apply to every owner feature." />
          <ul className="space-y-3 p-5 text-sm leading-relaxed text-muted">
            {[
              ['Owner-only routes', 'Every /api/owner/* route and every /owner/* page requires an active OWNER session. Admin, member, teacher, student and parent accounts are rejected.'],
              ['Isolated sign-in', '/prudy is the only place an OWNER account can sign in. Regular /login and all role-scoped login routes reject OWNER accounts.'],
              ['Immutable owner', 'Owner accounts cannot be disabled, deleted, password-reset, page-restricted, layout-edited or gated from any console action.'],
              ['Hashed gate passwords', 'Sign-in gates and page locks store bcrypt hashes only. Plaintext gate passwords are never returned by any endpoint or written to the audit trail.'],
              ['Audit trail', 'Account disable/enable, session revocations, access changes, layouts, locks, notifications and site shutdowns are all recorded with request context.'],
              ['Kill switch isolation', 'While the website is shut down, only owner login, owner refresh/logout, /owner pages and owner API requests remain reachable.'],
            ].map(([title, text]) => (
              <li key={title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  {title === 'Hashed gate passwords' ? <LockKeyhole size={14} aria-hidden="true" /> : <ShieldCheck size={14} aria-hidden="true" />}
                </span>
                <span>
                  <span className="block text-xs font-extrabold uppercase tracking-wide text-ink">{title}</span>
                  <span className="mt-0.5 block text-xs">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};
