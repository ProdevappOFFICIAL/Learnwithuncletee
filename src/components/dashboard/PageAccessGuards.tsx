import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, LockKeyhole, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiPost } from '@/lib/api';
import { pageLabelOf } from '@/data/pageRegistry';
import { ROUTES } from '@/routes/paths';

const homeForRole = (role?: string) => {
  if (role === 'STUDENT' || role === 'PARENT') return ROUTES.studentDashboard;
  if (role === 'TEACHER') return ROUTES.teacherDashboard;
  return ROUTES.adminDashboard;
};

const inputClass =
  'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

/** Owner-set page lock prompt shown inside the dashboard shell. */
export const PageLockGate = ({
  pageKey,
  label,
  unlockMinutes,
}: {
  pageKey: string;
  label?: string;
  unlockMinutes?: number;
}) => {
  const { refresh } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pageTitle = label ?? pageLabelOf(pageKey);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password) {
      setError('Enter the page password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/access/pages/${encodeURIComponent(pageKey)}/unlock`, { password });
      setPassword('');
      await refresh();
    } catch (e: any) {
      setError(e?.message ?? 'Could not unlock this page.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg py-8">
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className="bg-brand-900 px-6 py-6 text-white">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-lime-accent text-brand-900">
            <LockKeyhole size={22} aria-hidden="true" />
          </span>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.24em] text-lime-accent">
            Owner page lock
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold">{pageTitle} is locked</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            The school owner has protected this page with a password. Enter it to unlock the page for your current session.
          </p>
        </div>
        <form onSubmit={submit} className="space-y-4 p-6">
          {error && (
            <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </p>
          )}
          <label className="block text-sm font-semibold text-ink">
            Page password
            <div className="relative">
              <KeyRound
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 mt-1 -translate-y-1/2 text-muted"
              />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="off"
                autoFocus
                placeholder="Enter password"
                className={`${inputClass} pl-9`}
              />
            </div>
          </label>
          {unlockMinutes ? (
            <p className="text-xs leading-relaxed text-muted">
              After unlocking, access stays open on this device for up to {unlockMinutes} minute
              {unlockMinutes === 1 ? '' : 's'}. Signing out or the owner re-locking the page ends it early.
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 w-full items-center justify-center rounded bg-brand-900 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {busy ? 'Unlocking…' : 'Unlock page'}
          </button>
        </form>
      </div>
    </div>
  );
};

/** Shown when the owner has denied this page for the signed-in account. */
export const PageAccessDenied = ({
  pageKey,
  label,
  embedded = false,
}: {
  pageKey: string;
  label?: string;
  embedded?: boolean;
}) => {
  const { user } = useAuth();
  const pageTitle = label ?? pageLabelOf(pageKey);
  return (
    <div className={`mx-auto max-w-lg ${embedded ? 'py-10' : 'py-8'}`}>
      <div className="rounded-2xl border border-rose-200 bg-white p-7 text-center shadow-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-700">
          <ShieldAlert size={26} aria-hidden="true" />
        </span>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.24em] text-rose-600">
          Owner access control
        </p>
        <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">{pageTitle} is disabled</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Access to this page has been turned off for your account by the school owner. Contact the school office if you need it restored.
        </p>
        <Link
          to={homeForRole(user?.role)}
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded bg-brand-900 px-5 text-sm font-bold text-white hover:bg-brand-700"
        >
          Back to my dashboard
        </Link>
      </div>
    </div>
  );
};

/**
 * Route-level wrapper for pages that live outside DashboardLayout (e.g. the
 * pupil examination hall). Inside the dashboard shell, DashboardLayout handles
 * the same checks itself.
 */
export const PageAccessBoundary = ({
  pageKey,
  children,
}: {
  pageKey: string | null;
  children: ReactNode;
}) => {
  const { user } = useAuth();
  if (!pageKey) return <>{children}</>;
  const access = user?.pageAccess?.[pageKey];
  if (!access) return <>{children}</>;
  if (!access.allowed) {
    return (
      <div className="min-h-screen bg-cream px-5">
        <PageAccessDenied pageKey={pageKey} embedded />
      </div>
    );
  }
  if (access.locked && !access.unlocked) {
    return (
      <div className="min-h-screen bg-cream px-5">
        <PageLockGate pageKey={pageKey} unlockMinutes={access.unlockMinutes} />
      </div>
    );
  }
  return <>{children}</>;
};
