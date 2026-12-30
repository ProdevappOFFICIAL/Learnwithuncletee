import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, LockKeyhole, ShieldCheck, ShieldAlert } from 'lucide-react';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { ROUTES } from '@/routes/paths';
import { isGateChallenge, useAuth } from '@/context/AuthContext';

const inputClass =
  'mt-2 min-h-12 w-full rounded-lg border border-white/15 bg-white/5 px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-lime-accent focus:ring-2 focus:ring-lime-accent/20';

/**
 * Hidden administrator login entrance at /learnwithuncletee-adminstrator.
 * Not linked from anywhere, excluded from the sitemap and set to noindex.
 * Only active school ADMIN accounts can sign in here; owners use /prudy.
 */
export const AdminLoginPage = () => {
  const { login, verifyGate, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [gate, setGate] = useState<{ gateToken: string; remember: boolean; identity: string } | null>(
    null,
  );
  const [gatePassword, setGatePassword] = useState('');

  const stateFrom = String((location.state as any)?.from ?? '');
  const target = stateFrom.startsWith('/dashboard') ? stateFrom : ROUTES.adminDashboard;

  useEffect(() => {
    if (!loading && user?.role === 'ADMIN') {
      navigate(target, { replace: true });
    }
  }, [loading, user?.role, navigate, target]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!identity.trim() || !password) {
      setError('Enter your admin email/staff code and password.');
      return;
    }
    setBusy(true);
    try {
      const outcome = await login(identity.trim(), password, { role: 'ADMIN', remember: true });
      if (isGateChallenge(outcome)) {
        setGate({ gateToken: outcome.gateToken, remember: true, identity: identity.trim() });
        setPassword('');
        return;
      }
      if (outcome.role !== 'ADMIN') {
        setError('Administrator access only.');
        return;
      }
      navigate(target, { replace: true });
    } catch (err: any) {
      const message = String(err?.message ?? 'Invalid administrator credentials.');
      setError(
        /owner accounts must sign in/i.test(message)
          ? 'Owner accounts must sign in at /prudy.'
          : message,
      );
    } finally {
      setBusy(false);
    }
  };

  const submitGate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!gate) return;
    if (!gatePassword) {
      setError('Enter the verification password to continue.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const me = await verifyGate(gate.gateToken, gatePassword, { remember: gate.remember });
      if (me.role !== 'ADMIN') {
        setError('Administrator access only.');
        return;
      }
      setGate(null);
      navigate(target, { replace: true });
    } catch (err: any) {
      setError(err?.message ?? 'Incorrect gate password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#06170e] px-5 py-12 text-white">
      <PageMetadata
        title="Administrator Access"
        description="Restricted administrator access to the Learnwithuncletee school portal."
        robots="noindex, nofollow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 18%, rgba(11,107,58,.6), transparent 40%), radial-gradient(circle at 86% 80%, rgba(183,227,107,.16), transparent 44%)',
        }}
      />
      <section className="relative w-full max-w-md rounded-2xl border border-white/10 bg-black/30 p-7 backdrop-blur sm:p-9">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-accent text-brand-900">
            <ShieldCheck size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-lime-accent">
              Restricted entrance
            </p>
            <h1 className="font-display text-xl font-extrabold">Administrator Access</h1>
          </div>
        </div>

        {gate ? (
          <>
            <p className="mt-5 flex items-start gap-2 rounded-lg border border-lime-accent/25 bg-lime-accent/10 px-3 py-2.5 text-xs leading-relaxed text-lime-50">
              <LockKeyhole size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <span className="font-bold">{gate.identity}</span> is protected by an owner-set
                sign-in gate. Enter the verification password to finish signing in.
              </span>
            </p>
            {error && (
              <p role="alert" className="mt-4 border-l-2 border-rose-400 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}
            <form onSubmit={submitGate} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold text-white/85">
                Verification password
                <input
                  type="password"
                  value={gatePassword}
                  onChange={(event) => setGatePassword(event.target.value)}
                  autoComplete="off"
                  autoFocus
                  className={inputClass}
                  required
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-lime-accent px-5 text-sm font-extrabold text-brand-900 transition hover:bg-white disabled:opacity-60"
              >
                {busy ? 'Verifying…' : 'Verify & continue'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setGate(null);
                  setGatePassword('');
                  setError(null);
                }}
                className="min-h-10 w-full rounded-lg border border-white/15 px-4 text-xs font-bold text-white/70 hover:text-white disabled:opacity-60"
              >
                Cancel and use another account
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-5 text-sm leading-6 text-white/60">
              This entrance is for school administrators only. Students, parents, teachers and staff
              should use the regular portal login.
            </p>

            {user && user.role !== 'ADMIN' && (
              <p className="mt-4 flex items-start gap-2 rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs text-amber-100">
                <ShieldAlert size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  You are signed in as {user.user_name} ({user.role}). Signing in below will switch
                  this device to the administrator account.
                </span>
              </p>
            )}

            {error && (
              <p role="alert" className="mt-4 border-l-2 border-rose-400 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            <form onSubmit={submit} className="mt-6 space-y-4">
              <label className="block text-sm font-semibold text-white/85">
                Admin email or staff code
                <input
                  type="text"
                  value={identity}
                  onChange={(event) => setIdentity(event.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="admin@learnwithuncletee.org"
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
                    placeholder="Enter admin password"
                    className={`${inputClass} pl-9`}
                    required
                  />
                </div>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-lime-accent px-5 text-sm font-extrabold text-brand-900 transition hover:bg-white disabled:opacity-60"
              >
                <LockKeyhole size={16} aria-hidden="true" />
                {busy ? 'Verifying…' : 'Enter Admin Console'}
              </button>
            </form>

            <p className="mt-6 text-center text-[10px] uppercase tracking-[0.2em] text-white/30">
              Learnwithuncletee · Administrator entrance
            </p>
          </>
        )}
      </section>
    </main>
  );
};
