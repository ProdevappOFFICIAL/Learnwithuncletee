import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { ROUTES } from '@/routes/paths';
import { isGateChallenge, useAuth } from '@/context/AuthContext';

const inputClass =
  'mt-2 min-h-12 w-full rounded border border-white/15 bg-white/5 px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-lime-accent focus:ring-2 focus:ring-lime-accent/20';

/**
 * Dedicated owner-only login page at /prudy. Hidden from navigation, sitemap
 * and search engines. Only an active OWNER account can pass this screen.
 */
export const OwnerLoginPage = () => {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('prudy@learnwithuncletee.org');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user?.role === 'OWNER') {
      navigate(ROUTES.ownerDashboard, { replace: true });
    }
  }, [loading, user?.role, navigate]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter the owner email and password.');
      return;
    }
    setBusy(true);
    try {
      const me = await login(email.trim(), password, { role: 'OWNER', remember: true });
      if (isGateChallenge(me) || me.role !== 'OWNER') {
        setError('Owner access only.');
        return;
      }
      navigate(ROUTES.ownerDashboard, { replace: true });
    } catch (err: any) {
      setError(err?.message ?? 'Invalid owner credentials.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#06170e] px-5 py-12 text-white">
      <PageMetadata
        title="Owner Access"
        description="Restricted owner access to the Learnwithuncletee platform console."
        robots="noindex, nofollow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 15% 15%, rgba(11,107,58,.55), transparent 38%), radial-gradient(circle at 85% 85%, rgba(183,227,107,.16), transparent 42%)',
        }}
      />
      <section className="relative w-full max-w-md rounded-2xl border border-white/10 bg-black/25 p-7 shadow-2xl backdrop-blur sm:p-9">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-accent text-brand-900">
            <LockKeyhole size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-lime-accent">Restricted</p>
            <h1 className="font-display text-xl font-extrabold">Owner Access</h1>
          </div>
        </div>

        <p className="mt-5 text-sm leading-6 text-white/60">
          This entrance is for the platform owner only. All administrator, staff and student accounts must use the regular portal login.
        </p>

        {user && user.role !== 'OWNER' && (
          <p className="mt-4 rounded border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs text-amber-100">
            You are currently signed in as {user.user_name} ({user.role}). Signing in below will switch this device to the owner account.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-4 border-l-2 border-rose-400 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-white/85">
            Owner email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              placeholder="owner@learnwithuncletee.org"
              className={inputClass}
              required
            />
          </label>
          <label className="block text-sm font-semibold text-white/85">
            Password
            <div className="relative">
              <KeyRound
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 mt-1 -translate-y-1/2 text-white/35"
              />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="Enter owner password"
                className={`${inputClass} pl-9`}
                required
              />
            </div>
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded bg-lime-accent px-5 text-sm font-extrabold text-brand-900 transition hover:bg-white disabled:opacity-60"
          >
            <ShieldCheck size={16} aria-hidden="true" />
            {busy ? 'Verifying…' : 'Enter Owner Console'}
          </button>
        </form>

        <p className="mt-6 text-center text-[10px] uppercase tracking-[0.2em] text-white/30">
          Learnwithuncletee · Owner Console
        </p>
      </section>
    </main>
  );
};
