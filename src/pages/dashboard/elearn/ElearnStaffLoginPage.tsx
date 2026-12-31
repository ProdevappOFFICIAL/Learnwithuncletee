import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, GraduationCap, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { ROUTES } from '@/routes/paths';
import { useAuth } from '@/context/AuthContext';
import { useElearnStaff } from '@/elearning/auth/ElearnAuthContext';

/**
 * Elearn staff sign-in (/dashboard/elearn/login) for native Elearn ADMIN and
 * MEMBER accounts. School admins who are already signed in on the school
 * portal are auto-linked and never see this screen.
 */
export const ElearnStaffLoginPage = () => {
  const { status, error, signInStaff, retry } = useElearnStaff();
  const { user: schoolUser } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'authenticated') navigate(ROUTES.elearnConsole, { replace: true });
  }, [status, navigate]);

  if (status === 'authenticated') return <Navigate to={ROUTES.elearnConsole} replace />;

  if (status === 'loading' || status === 'linking') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#06170e] px-5 text-emerald-50">
        <div className="flex items-center gap-3 text-sm font-semibold">
          <Loader2 size={18} className="animate-spin text-lime-300" aria-hidden="true" />
          {status === 'linking' ? 'Linking your school admin account to Elearn…' : 'Checking your Elearn session…'}
        </div>
      </main>
    );
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError('Enter your Elearn staff email and password.');
      return;
    }
    setBusy(true);
    try {
      await signInStaff(email.trim(), password);
      navigate(ROUTES.elearnConsole, { replace: true });
    } catch (err: any) {
      setFormError(err?.message ?? 'Invalid staff credentials.');
    } finally {
      setBusy(false);
    }
  };

  const schoolAdmin = schoolUser?.role === 'ADMIN';

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#06170e] px-5 py-12 text-white">
      <PageMetadata
        title="Elearn Staff Sign In"
        description="Restricted Learnwithuncletee Elearn staff access."
        robots="noindex, nofollow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 18%, rgba(11,107,58,.6), transparent 42%), radial-gradient(circle at 86% 80%, rgba(183,227,107,.16), transparent 44%)',
        }}
      />
      <section className="relative w-full max-w-md rounded-2xl border border-white/10 bg-black/30 p-7 backdrop-blur sm:p-9">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-300 text-emerald-950">
            <GraduationCap size={21} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-lime-300">
              Learnwithuncletee Elearn
            </p>
            <h1 className="font-display text-xl font-extrabold">Staff Sign In</h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-6 text-white/65">
          This entrance is for Elearn administrators and members. Students sign in on the public
          Elearning site. School admins signed in on the school portal are linked automatically —
          no separate login needed.
        </p>

        {status === 'error' && (
          <div className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/10 px-3.5 py-3 text-xs leading-relaxed text-amber-100">
            <p className="font-bold">{error ?? 'Could not link your school admin account.'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  retry().then(() => navigate(ROUTES.elearnConsole)).catch(() => {});
                }}
                className="inline-flex min-h-9 items-center rounded-full bg-lime-300 px-3.5 text-[11px] font-extrabold text-emerald-950 hover:bg-white"
              >
                Retry auto-link
              </button>
              {schoolAdmin && (
                <Link
                  to={ROUTES.adminDashboard}
                  className="inline-flex min-h-9 items-center rounded-full border border-white/20 px-3.5 text-[11px] font-bold text-white/80 hover:text-white"
                >
                  Back to school dashboard
                </Link>
              )}
            </div>
          </div>
        )}

        {formError && (
          <p
            role="alert"
            className="mt-4 border-l-2 border-rose-400 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
          >
            {formError}
          </p>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-white/85">
            Staff email
            <div className="relative">
              <Mail
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 mt-1 -translate-y-1/2 text-white/35"
              />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@learnwithuncletee.org"
                className="mt-2 min-h-12 w-full rounded-xl border border-white/15 bg-white/5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-lime-300 focus:ring-2 focus:ring-lime-300/20"
                required
              />
            </div>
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
                placeholder="Enter your password"
                className="mt-2 min-h-12 w-full rounded-xl border border-white/15 bg-white/5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-lime-300 focus:ring-2 focus:ring-lime-300/20"
                required
              />
            </div>
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-lime-300 px-5 text-sm font-extrabold text-emerald-950 transition hover:bg-white disabled:opacity-60"
          >
            <ShieldCheck size={16} aria-hidden="true" />
            {busy ? 'Signing in…' : 'Open Elearn Console'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between gap-2 text-[11px] font-semibold text-white/45">
          <Link to="/elearning" className="inline-flex items-center gap-1 hover:text-white">
            <ArrowLeft size={12} aria-hidden="true" /> Public Elearning
          </Link>
          <span>Students use /elearning/login</span>
        </div>
      </section>
    </main>
  );
};
