import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ElearnLink as Link,
  useElearnNavigate as useNavigate,
  useIsElearnHost,
} from '@/elearning/host';
import { resolveElearnRedirect, schoolSiteHref } from '@/elearning/hostUtils';
import { ArrowRight, LogIn, UserPlus } from 'lucide-react';
import { useElearnLearner } from '../auth/ElearnAuthContext';
import { btnPrimary } from '@/components/elearn-admin/ElearnAdminUI';

const fieldCls =
  'mt-1.5 min-h-12 w-full rounded border border-line bg-white px-4 text-sm text-ink outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100';

const AuthShell = ({
  icon,
  eyebrow,
  title,
  subtitle,
  children,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) => (
  <div className="mx-auto grid min-h-[calc(100vh-220px)] max-w-5xl overflow-hidden rounded border border-line bg-white shadow-[0_24px_70px_-48px_rgba(5,46,26,0.55)] lg:grid-cols-[0.95fr_1.05fr]">
    <div className="relative flex flex-col justify-center overflow-hidden bg-brand-900 p-8 text-white sm:p-11">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'radial-gradient(circle at 85% 15%, rgba(183,227,107,.3), transparent 42%), radial-gradient(circle at 10% 90%, rgba(16,185,129,.35), transparent 48%)',
        }}
      />
      <div className="relative">
        <span className="flex h-12 w-12 items-center justify-center rounded bg-lime-accent text-brand-900">
          {icon}
        </span>
        <div className="sr-only">
          <p>{eyebrow}</p>
          <h1>{title}</h1>
        </div>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-brand-50/80">{subtitle}</p>
        <ul className="mt-8 space-y-3 text-xs font-semibold text-brand-50/75">
          <li>• Separate Elearn student account — not your school portal login.</li>
          <li>• Sync lesson progress, bookmarks, CBT results and leaderboard XP across devices.</li>
          <li>• Practise JAMB, WAEC, NECO and custom CBTs with detailed corrections.</li>
        </ul>
      </div>
    </div>
    <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">{children}</div>
  </div>
);

export const ElearnLoginPage = () => {
  const { user, login } = useElearnLearner();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isElearnHost = useIsElearnHost();
  const redirect = searchParams.get('redirect') ?? '';
  const safeRedirect = resolveElearnRedirect(redirect, isElearnHost);
  const staffLoginHref = schoolSiteHref('/dashboard/elearn/login', isElearnHost);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) navigate(safeRedirect, { replace: true });
  }, [user, navigate, safeRedirect]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(safeRedirect, { replace: true });
    } catch (err: any) {
      setError(err?.message ?? 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      icon={<LogIn size={22} aria-hidden="true" />}
      eyebrow="Student sign in"
      title="Welcome back, learner"
      subtitle="Sign in with your Elearn student account to continue where you left off."
    >
      {error && (
        <p role="alert" className="mb-4 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}
      <form onSubmit={submit} className="space-y-5">
        <label className="block text-[11px] font-extrabold text-ink">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className={fieldCls} required />
        </label>
        <label className="block text-[11px] font-extrabold text-ink">
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Your password" className={fieldCls} required />
        </label>
        <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded bg-brand-900 px-5 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:opacity-60">
          {busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={15} aria-hidden="true" />
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-muted">
        New to Elearning?{' '}
        <Link
          to={redirect ? `/elearning/register?redirect=${encodeURIComponent(redirect)}` : '/elearning/register'}
          className="font-extrabold text-brand-800 hover:underline"
        >
          Create a student account
        </Link>
      </p>
      <p className="mt-2 text-center text-[10px] text-muted">
        Staff? Use the <a href={staffLoginHref} className="font-bold text-brand-700 hover:underline">Elearn staff sign in</a>.
      </p>
    </AuthShell>
  );
};

export const ElearnRegisterPage = () => {
  const { user, register } = useElearnLearner();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isElearnHost = useIsElearnHost();
  const safeRedirect = resolveElearnRedirect(searchParams.get('redirect') ?? '', isElearnHost);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) navigate(safeRedirect, { replace: true });
  }, [user, navigate, safeRedirect]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const result = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      if (result.requiresApproval) {
        setPendingMessage(result.message);
      } else {
        navigate(safeRedirect, { replace: true });
      }
    } catch (err: any) {
      setError(err?.message ?? 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  };

  if (pendingMessage) {
    return (
      <AuthShell
        icon={<UserPlus size={22} aria-hidden="true" />}
        eyebrow="Account created"
        title="Almost there!"
        subtitle={pendingMessage}
      >
        <p className="rounded border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          An administrator needs to approve your account before you can sign in. Once approved,
          use the student sign-in page with your email and password.
        </p>
        <Link to="/elearning/login" className={`${btnPrimary} mt-4 w-full`}>
          Go to student sign in
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      icon={<UserPlus size={22} aria-hidden="true" />}
      eyebrow="Student sign up"
      title="Start learning for free"
      subtitle="Create your Elearn student account. It is completely separate from your school portal login."
    >
      {error && (
        <p role="alert" className="mb-4 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}
      <form onSubmit={submit} className="space-y-5">
        <label className="block text-[11px] font-extrabold text-ink">
          Full name
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" placeholder="e.g. Tolu Adebayo" className={fieldCls} required />
        </label>
        <label className="block text-[11px] font-extrabold text-ink">
          Email
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" placeholder="you@example.com" className={fieldCls} required />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-[11px] font-extrabold text-ink">
            Password
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" placeholder="At least 8 characters" className={fieldCls} required minLength={8} />
          </label>
          <label className="block text-[11px] font-extrabold text-ink">
            Confirm password
            <input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} autoComplete="new-password" placeholder="Repeat password" className={fieldCls} required minLength={8} />
          </label>
        </div>
        <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded bg-brand-900 px-5 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:opacity-60">
          {busy ? 'Creating account…' : 'Create student account'} <ArrowRight size={15} aria-hidden="true" />
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-muted">
        Already have an account?{' '}
        <Link to="/elearning/login" className="font-extrabold text-brand-800 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
};
