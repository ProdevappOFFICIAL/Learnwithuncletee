import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@/routes/paths';
import { loginPageTitle, parseLoginRole } from '@/routes/pageMeta';
import { siteInfo } from '@/data/content';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { ChevronLeft, LockKeyhole } from 'lucide-react';
import { avatarOf, isGateChallenge, useAuth } from '@/context/AuthContext';
import { apiPost } from '@/lib/api';
import { siteLogoSrc } from '@/lib/branding';

const inputClass = 'mt-2 min-h-12 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

const homeForRole = (role: string) => {
  if (role === 'STUDENT' || role === 'PARENT') return ROUTES.studentDashboard;
  if (role === 'TEACHER') return ROUTES.teacherDashboard;
  if (role === 'OWNER') return ROUTES.ownerDashboard;
  // ADMIN and MEMBER use the admin dashboard shell.
  return ROUTES.adminDashboard;
};

type Mode = 'login' | 'signup' | 'recovery';
type RoleHint = 'STUDENT' | 'TEACHER' | 'MEMBER' | 'ADMIN';

const ROLES: { value: RoleHint; label: string; placeholder: string; fieldLabel: string }[] = [
  { value: 'STUDENT', label: 'Student', placeholder: 'Admission no or email',  fieldLabel: 'Admission No / Email' },
  { value: 'TEACHER', label: 'Teacher', placeholder: 'Staff code or email',    fieldLabel: 'Staff Code / Email'   },
  { value: 'MEMBER',  label: 'Member',  placeholder: 'Staff code or email',    fieldLabel: 'Staff Code / Email'   },
];

export const LoginPage = () => {
  const [searchParams] = useSearchParams();
  // Accept both `role` and the common typo `rol` (e.g. /login?rol=admin).
  const rawRoleParam = searchParams.get('role') ?? searchParams.get('rol');
  const requestedRole = parseLoginRole(rawRoleParam);
  const [mode, setMode] = useState<Mode>(() =>
    searchParams.get('mode') === 'signup' ? 'signup' : 'login',
  );
  const [roleHint, setRoleHint] = useState<RoleHint>(() => {
    const parsed = parseLoginRole(rawRoleParam);
    return parsed && parsed !== 'ADMIN' ? parsed : 'STUDENT';
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [gateChallenge, setGateChallenge] = useState<{
    gateToken: string;
    remember: boolean;
    identity: string;
    scope: string;
  } | null>(null);
  const { login, verifyGate, user, loading: sessionLoading, accounts, switchAccount } = useAuth();
  const navigate = useNavigate();
  const fromDesktop = searchParams.get('source') === 'desktop';

  const switchMode = (m: Mode) => { setMode(m); setError(null); setSuccess(null); };

  const currentRole = ROLES.find((r) => r.value === roleHint) ?? ROLES[0];

  const pageTitle = loginPageTitle(mode, roleHint);
  const pageDescription =
    mode === 'signup'
      ? 'Create a student or parent account for the Learnwithuncletee school portal.'
      : mode === 'recovery'
        ? `Recover the ${currentRole.label.toLowerCase()} account you use for the Learnwithuncletee school portal.`
        : `${currentRole.label} sign-in for the Learnwithuncletee school portal.`;

  // Already signed in? Never show the credential form again — send the account
  // to the dashboard for its actual role (or the desktop hand-off page).
  const redirectTo = user
    ? fromDesktop
      ? ROUTES.connectDesktop
      : homeForRole(user.role)
    : null;

  useEffect(() => {
    if (sessionLoading || !redirectTo || mode !== 'login') return;
    navigate(redirectTo, { replace: true });
  }, [sessionLoading, redirectTo, mode, navigate]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (mode === 'recovery') {
      setError('Account recovery is handled by the school office — call Central Admin with your ID number.');
      return;
    }
    const form = new FormData(event.currentTarget);
    const identity = String(form.get('identity') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const remember = form.get('remember') === 'on';
    setBusy(true);
    try {
      const result = await login(identity, password, { remember, role: roleHint });
      if (isGateChallenge(result)) {
        setGateChallenge({
          gateToken: result.gateToken,
          remember,
          identity,
          scope: result.gate.scope,
        });
        return;
      }
      // Desktop connect flow: the app opened /login?source=desktop — hand off
      // to the exchange-code page instead of the role dashboard.
      navigate(fromDesktop ? ROUTES.connectDesktop : homeForRole(result.role));
    } catch (e: any) {
      setError(e?.message ?? 'Sign-in failed. Check your credentials.');
    } finally {
      setBusy(false);
    }
  };

  const handleGateVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!gateChallenge) return;
    setError(null);
    const form = new FormData(event.currentTarget);
    const gatePassword = String(form.get('gate_password') ?? '');
    if (!gatePassword) {
      setError('Enter the verification password to continue.');
      return;
    }
    setBusy(true);
    try {
      const me = await verifyGate(gateChallenge.gateToken, gatePassword, {
        remember: gateChallenge.remember,
      });
      setGateChallenge(null);
      navigate(fromDesktop ? ROUTES.connectDesktop : homeForRole(me.role));
    } catch (e: any) {
      setError(e?.message ?? 'Incorrect gate password.');
    } finally {
      setBusy(false);
    }
  };

  const cancelGate = () => {
    setGateChallenge(null);
    setError(null);
    setSuccess(null);
  };

  const handleSwitch = async (accountId: string) => {
    setError(null);
    setSwitchingId(accountId);
    try {
      const me = await switchAccount(accountId);
      navigate(fromDesktop ? ROUTES.connectDesktop : homeForRole(me.role), { replace: true });
    } catch (e: any) {
      setError(e?.message ?? 'Could not switch account.');
    } finally {
      setSwitchingId(null);
    }
  };

  const handleSignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      user_name: String(form.get('user_name') ?? '').trim(),
      user_email: String(form.get('user_email') ?? '').trim(),
      user_password: String(form.get('user_password') ?? ''),
      role: String(form.get('role') ?? 'STUDENT'),
    };
    if (payload.user_password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setBusy(true);
    try {
      const res = await apiPost('/auth/signup', payload);
      setSuccess(res.message ?? 'Account created. It is pending school approval — you can sign in once activated.');
      event.currentTarget.reset();
    } catch (e: any) {
      setError(e?.message ?? 'Could not create account.');
    } finally {
      setBusy(false);
    }
  };

  // Admin sign-in lives on its own hidden route; `/login?role=admin` (and the
  // common typo `?rol=admin`) redirects there so it never lands on a dead page.
  if (requestedRole === 'ADMIN') {
    return <Navigate to={ROUTES.adminLogin} replace />;
  }

  const visibleAccounts = accounts.filter(
    (account) => !['ADMIN', 'OWNER'].includes(String(account.user.role ?? '').toUpperCase()),
  );

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_.95fr]">
      <PageMetadata title={pageTitle} description={pageDescription} robots="noindex, nofollow" />

      {/* ── Left hero panel ── */}
      <section
        className="relative isolate flex min-h-[340px] items-end overflow-hidden bg-brand-900 p-7 text-white sm:p-12 lg:min-h-screen lg:p-16"
        style={{ backgroundImage: 'linear-gradient(0deg,rgba(4,46,26,.92),rgba(4,58,33,.25)),url(/school.JPG)', backgroundPosition: 'center', backgroundSize: 'cover' }}
      >
        <div className="relative max-w-xl">
          <Link to={ROUTES.home} className="mb-10 inline-flex items-center gap-3">
            <img src={siteLogoSrc()} alt="" className="h-12 w-12 rounded-full object-cover" />
            <span className="font-extrabold">{siteInfo.name}</span>
          </Link>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-lime-accent">School portal</p>
          <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">Your school day, connected.</h1>
          <p className="mt-4 max-w-lg leading-relaxed text-white/80">Access the school portal for student, parent, teacher and staff accounts.</p>
        </div>
      </section>

      {/* ── Right form panel ── */}
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link to={ROUTES.home} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-500">
            <ChevronLeft aria-hidden="true" size={16} />Back to website
          </Link>

          <div className="w-full max-w-md border mt-6 border-line bg-cream px-4 pb-10 rounded">

            {/* ── Eyebrow + heading ── */}
            <p className="mt-6 text-xs font-bold uppercase tracking-widest text-brand-700">
              {mode === 'login' ? 'Secure access' : mode === 'signup' ? 'New here' : 'Account recovery'}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold">
              {mode === 'login' ? 'Portal Login' : mode === 'signup' ? 'Create account' : 'Forgot your password?'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {mode === 'login'
                ? 'Select your role, then sign in with your school credentials.'
                : mode === 'signup'
                  ? 'Students and parents can self-register. Staff accounts are created by the school.'
                  : 'Enter your account email or ID and contact the school office to complete recovery.'}
            </p>

            {/* ── Role picker (login + recovery only) ── */}
            {(mode === 'login' || mode === 'recovery') && !gateChallenge && !(user && mode === 'login') && (
              <div
                className="mt-6 grid grid-cols-3 gap-1 rounded-lg border border-line bg-white p-1"
                role="group"
                aria-label="Select your role"
              >
                {ROLES.map((r) => (
                  <button
                    key={r.value}
                    id={`role-btn-${r.value.toLowerCase()}`}
                    type="button"
                    aria-pressed={roleHint === r.value}
                    onClick={() => {
                      setRoleHint(r.value);
                      setError(null);
                    }}
                    className={`rounded-md py-2.5 text-sm font-bold transition-all duration-150 ${
                      roleHint === r.value
                        ? 'bg-brand-900 text-white shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}

            {/* ── Saved accounts on this device ── */}
            {!sessionLoading && !user && mode === 'login' && !gateChallenge && visibleAccounts.length > 0 && (
              <div className="mt-5 rounded border border-line bg-white p-3">
                <p className="text-[10px] font-bold uppercase tracking-[.16em] text-brand-700">
                  Continue as
                </p>
                <div className="mt-2 space-y-1.5">
                  {visibleAccounts.map((account) => {
                    const avatar = avatarOf(account.user);
                    return (
                      <button
                        key={account.id}
                        type="button"
                        onClick={() => void handleSwitch(account.id)}
                        disabled={Boolean(switchingId)}
                        className="flex w-full items-center gap-3 rounded px-2 py-2 text-left transition-colors hover:bg-cream disabled:opacity-60"
                      >
                        {avatar ? (
                          <img src={avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-900 text-[10px] font-extrabold text-lime-accent">
                            {account.user.user_name
                              .split(' ')
                              .map((part) => part.replace('.', '')[0])
                              .filter(Boolean)
                              .slice(0, 2)
                              .join('')
                              .toUpperCase() || 'LW'}
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-ink">
                            {account.user.user_name}
                          </span>
                          <span className="block truncate text-[11px] text-muted">
                            {account.user.user_email}
                          </span>
                        </span>
                        <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-brand-700">
                          {switchingId === account.id ? 'Opening…' : 'Switch'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── Session loading skeleton ── */}
            {sessionLoading ? (
              <div className="mt-8 space-y-5" aria-label="Checking session">
                <div className="lw-shimmer h-12 rounded-xl" />
                <div className="lw-shimmer h-12 rounded-xl" />
                <div className="lw-shimmer h-12 rounded-xl opacity-70" />
              </div>

            ) : user && mode === 'login' ? (
              /* ── Session already active: the effect above is redirecting ── */
              <div className="mt-8 space-y-5" aria-label="Redirecting to your dashboard">
                <div className="lw-shimmer h-12 rounded-xl" />
                <div className="lw-shimmer h-12 rounded-xl" />
                <p className="text-sm font-semibold text-muted">Taking you to your dashboard…</p>
              </div>

            ) : gateChallenge && mode === 'login' ? (
              /* ── Owner-set sign-in gate: second password ── */
              <div className="mt-8">
                <div className="flex items-start gap-3 rounded border border-brand-200 bg-brand-50 px-4 py-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
                    <LockKeyhole size={16} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-brand-900">Extra verification required</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      <span className="font-bold text-ink">{gateChallenge.identity}</span> is protected by an owner-set sign-in gate. Enter the verification password to finish signing in.
                    </p>
                  </div>
                </div>
                <form className="mt-5 space-y-4" onSubmit={handleGateVerify}>
                  <label className="block text-sm font-semibold">
                    Verification password
                    <input
                      className={inputClass}
                      name="gate_password"
                      type="password"
                      autoComplete="off"
                      autoFocus
                      required
                      placeholder="Enter gate password"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-12 w-full rounded bg-brand-900 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    {busy ? 'Verifying…' : 'Verify & continue'}
                  </button>
                  <button
                    type="button"
                    onClick={cancelGate}
                    disabled={busy}
                    className="min-h-10 w-full rounded border border-line bg-white px-5 text-sm font-bold text-muted hover:text-ink disabled:opacity-60"
                  >
                    Cancel and use another account
                  </button>
                </form>
              </div>

            ) : mode === 'signup' ? (
              /* ── Signup form ── */
              <form className="mt-8 space-y-5" onSubmit={handleSignup}>
                <label className="block text-sm font-semibold">Full name<input className={inputClass} name="user_name" autoComplete="name" required placeholder="e.g. Daniel E." /></label>
                <label className="block text-sm font-semibold">Email address<input className={inputClass} name="user_email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
                <label className="block text-sm font-semibold">I am a
                  <select className={inputClass} name="role" defaultValue="STUDENT">
                    <option value="STUDENT">Student</option>
                    <option value="PARENT">Parent / Guardian</option>
                  </select>
                </label>
                <label className="block text-sm font-semibold">Password (min 8 characters)<input className={inputClass} name="user_password" type="password" autoComplete="new-password" required minLength={8} /></label>
                <button type="submit" disabled={busy} className="min-h-12 w-full rounded bg-brand-500 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
                  {busy ? 'Creating…' : 'Create account'}
                </button>
              </form>

            ) : (
              /* ── Login / recovery form ── */
              <form className="mt-6 space-y-5" onSubmit={handleLogin}>
                <label className="block text-sm font-semibold">
                  {currentRole.fieldLabel}
                  <input
                    className={inputClass}
                    name="identity"
                    id="login-identity"
                    type="text"
                    autoComplete="username"
                    required
                    placeholder={currentRole.placeholder}
                  />
                </label>
                {mode === 'login' && (
                  <label className="block text-sm font-semibold">
                    Password
                    <input id="login-password" className={inputClass} name="password" type="password" autoComplete="current-password" required />
                  </label>
                )}
                {mode === 'login' && (
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
                    <input type="checkbox" name="remember" defaultChecked className="h-4 w-4 rounded accent-brand-700" />
                    Remember me on this device
                  </label>
                )}
                <button id="login-submit" type="submit" disabled={busy} className="min-h-12 w-full rounded bg-brand-500 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
                  {busy ? 'Signing in…' : mode === 'login' ? `Sign in as ${currentRole.label}` : 'Request recovery'}
                </button>
              </form>
            )}

            {error && <p role="alert" className="mt-4 border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
            {success && <p role="status" className="mt-4 border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{success}</p>}

            {mode === 'login' && (
              <button type="button" className="mt-5 text-sm font-semibold text-brand-700 underline underline-offset-4" onClick={() => switchMode('recovery')}>Forgot password?</button>
            )}
            {mode !== 'login' && (
              <button type="button" className="mt-5 text-sm font-semibold text-brand-700 underline underline-offset-4" onClick={() => switchMode('login')}>Return to login</button>
            )}

            <p className="hidden mt-10 border-t border-line pt-5 text-xs leading-relaxed text-muted">Your account role and permissions must be verified by the school. Role selection alone does not grant access.</p>
          </div>
        </div>
      </section>
    </main>
  );
};
