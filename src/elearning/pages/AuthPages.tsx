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
import { useElearnPublic, elearnKeys } from '../api';
import type { ElearnBootstrap } from '../types';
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
  <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
    <div className="relative overflow-hidden rounded bg-brand-900 p-6 text-white sm:p-8">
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
        <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[0.2em] text-lime-accent">{eyebrow}</p>
        <h1 className="mt-1.5 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-50/80">{subtitle}</p>
        <ul className="mt-5 space-y-2 text-xs font-semibold text-brand-50/75">
          <li>• Separate Elearn student account — not your school portal login.</li>
          <li>• Sync lesson progress, bookmarks and CBT results across devices.</li>
          <li>• Climb the leaderboard and ask teachers in Ask &amp; Answer.</li>
        </ul>
      </div>
    </div>
    <div className="rounded border border-line bg-white p-5 sm:p-7">{children}</div>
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
      <form onSubmit={submit} className="space-y-4">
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
        <Link to="/elearning/register" className="font-extrabold text-brand-800 hover:underline">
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
  const { data: bootstrap } = useElearnPublic<ElearnBootstrap>(elearnKeys.bootstrap, '/bootstrap');
  const [form, setForm] = useState({ name: '', email: '', classSlug: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) navigate('/elearning/me', { replace: true });
  }, [user, navigate]);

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
        ...(form.classSlug ? { classSlug: form.classSlug } : {}),
      });
      if (result.requiresApproval) {
        setPendingMessage(result.message);
      } else {
        navigate('/elearning/me', { replace: true });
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
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-[11px] font-extrabold text-ink">
          Full name
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" placeholder="e.g. Tolu Adebayo" className={fieldCls} required />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-[11px] font-extrabold text-ink">
            Email
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" placeholder="you@example.com" className={fieldCls} required />
          </label>
          <label className="block text-[11px] font-extrabold text-ink">
            Class (optional)
            <select value={form.classSlug} onChange={(e) => setForm({ ...form, classSlug: e.target.value })} className={fieldCls}>
              <option value="">Select your class</option>
              {(bootstrap?.classes ?? []).map((cls) => (
                <option key={cls.slug} value={cls.slug}>{cls.name}</option>
              ))}
            </select>
          </label>
        </div>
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
