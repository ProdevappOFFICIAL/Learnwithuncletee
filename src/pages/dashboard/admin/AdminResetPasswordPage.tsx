import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, KeyRound, Search, Wand2 } from 'lucide-react';
import {
  Card,
  CardHead,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Pill,
} from '@/components/dashboard/DashboardUI';
import { apiGet, apiPost } from '@/lib/api';

type ResetRole = 'STUDENT' | 'TEACHER' | 'MEMBER';

interface ResetUserRow {
  id: string;
  user_name: string;
  user_email: string;
  role: string;
  active: boolean;
  class?: { id: string; name: string } | null;
}

const ROLES: Array<{ id: ResetRole; label: string }> = [
  { id: 'STUDENT', label: 'Students' },
  { id: 'TEACHER', label: 'Teachers' },
  { id: 'MEMBER', label: 'Members' },
];

const inputClass =
  'mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

const generatePassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const pools = [upper, lower, digits, symbols];
  const random = (max: number) => {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] % max;
  };
  const chars = pools.map((pool) => pool[random(pool.length)]);
  const all = pools.join('');
  while (chars.length < 14) chars.push(all[random(all.length)]);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = random(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
};

export const AdminResetPasswordPage = () => {
  const [role, setRole] = useState<ResetRole>('STUDENT');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ResetUserRow | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ password: string; user: ResetUserRow } | null>(null);
  const [copied, setCopied] = useState(false);

  const users = useQuery({
    queryKey: ['reset-password-users', role, search],
    queryFn: async () =>
      (
        await apiGet<ResetUserRow[]>('/users', {
          role,
          limit: 100,
          searchTerm: search || undefined,
        })
      ).data,
  });

  const rows = useMemo(() => users.data ?? [], [users.data]);

  const switchRole = (next: ResetRole) => {
    setRole(next);
    setSelected(null);
    setPassword('');
    setConfirm('');
    setError(null);
    setResult(null);
  };

  const pick = (user: ResetUserRow) => {
    setSelected(user);
    setPassword('');
    setConfirm('');
    setError(null);
    setResult(null);
    setCopied(false);
  };

  const fillGenerated = () => {
    const next = generatePassword();
    setPassword(next);
    setConfirm(next);
    setShow(true);
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) {
      setError('Select a person first.');
      return;
    }
    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await apiPost<{ password: string; user: { id: string } }>(
        `/users/${selected.id}/password`,
        { password },
      );
      setResult({ password: response.data.password, user: selected });
      setPassword('');
      setConfirm('');
      setShow(false);
    } catch (err: any) {
      setError(err?.message ?? 'Could not reset the password');
    } finally {
      setBusy(false);
    }
  };

  const copyPassword = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Members · Admin only"
        title="Reset Password"
        text="Choose a student, teacher or member and set a new password without knowing their previous one. Their other signed-in devices will be signed out."
      />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
        <Card>
          <CardHead title="Choose a person" sub="Students, teachers and members in your school." />
          <div className="border-b border-line px-5 py-4">
            <div className="flex flex-wrap gap-2">
              {ROLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchRole(item.id)}
                  className={`min-h-10 rounded px-4 text-sm font-bold transition ${
                    role === item.id
                      ? 'bg-brand-900 text-white'
                      : 'border border-line bg-white text-muted hover:border-brand-400 hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <form
              className="mt-3 flex flex-wrap gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setSearch(searchInput.trim());
              }}
            >
              <label className="relative min-w-[220px] flex-1">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by name or email…"
                  aria-label="Search people"
                  className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
                />
              </label>
              <button
                type="submit"
                className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700"
              >
                Search
              </button>
            </form>
          </div>

          {users.isPending ? (
            <div className="p-5"><LoadingSkeleton rows={5} /></div>
          ) : users.isError ? (
            <div className="p-5"><ErrorState message="Could not load accounts" onRetry={() => users.refetch()} /></div>
          ) : rows.length === 0 ? (
            <div className="p-5"><EmptyState message="No matching accounts found." /></div>
          ) : (
            <ul className="max-h-[460px] divide-y divide-line overflow-y-auto">
              {rows.map((user) => {
                const active = selected?.id === user.id;
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() => pick(user)}
                      className={`flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition ${
                        active ? 'bg-brand-50' : 'hover:bg-cream'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-ink">{user.user_name}</span>
                        <span className="block truncate text-xs text-muted">{user.user_email}</span>
                        {user.class?.name && (
                          <span className="mt-0.5 block text-[11px] text-muted">{user.class.name}</span>
                        )}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <Pill tone={user.active ? 'emerald' : 'amber'}>
                          {user.active ? 'Active' : 'Pending'}
                        </Pill>
                        {active && <Check size={16} className="text-brand-700" aria-hidden="true" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHead
            title="Set new password"
            sub={selected ? `${selected.user_name} · ${selected.user_email}` : 'Select a person to continue.'}
          />
          <div className="space-y-4 p-5">
            {result && (
              <div className="rounded border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <p className="font-extrabold">Password updated for {result.user.user_name}</p>
                <p className="mt-1 text-xs text-emerald-800">
                  Share this new password with them once. It will not be shown again after you leave this page.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-emerald-200 bg-white px-3 py-2">
                  <code className="min-w-0 flex-1 break-all font-mono text-sm font-bold text-ink">
                    {result.password}
                  </code>
                  <button
                    type="button"
                    onClick={() => void copyPassword()}
                    className="inline-flex min-h-9 items-center rounded border border-line px-2.5 text-xs font-bold text-brand-800 hover:border-brand-500"
                  >
                    {copied ? <Check size={13} className="mr-1" /> : <Copy size={13} className="mr-1" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setSelected(null);
                  }}
                  className="mt-3 text-xs font-bold text-emerald-900 underline"
                >
                  Reset another password
                </button>
              </div>
            )}

            {!result && (
              <form onSubmit={submit} className="space-y-4">
                <div className="rounded border border-line bg-cream px-3 py-2.5 text-xs text-muted">
                  {selected ? (
                    <span>
                      <strong className="text-ink">{selected.user_name}</strong> · {selected.role} ·{' '}
                      {selected.user_email}
                    </span>
                  ) : (
                    'Choose a student, teacher or member from the list.'
                  )}
                </div>

                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wide text-muted">New password</span>
                  <input
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className={inputClass}
                    disabled={!selected}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wide text-muted">Confirm password</span>
                  <input
                    type={show ? 'text' : 'password'}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="Repeat the new password"
                    className={inputClass}
                    disabled={!selected}
                  />
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={fillGenerated}
                    disabled={!selected}
                    className="inline-flex min-h-10 items-center rounded border border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:opacity-50"
                  >
                    <Wand2 size={13} className="mr-1.5" aria-hidden="true" /> Generate strong password
                  </button>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-muted">
                    <input
                      type="checkbox"
                      checked={show}
                      onChange={(event) => setShow(event.target.checked)}
                      className="h-4 w-4 accent-brand-700"
                    />
                    Show password
                  </label>
                </div>

                {error && (
                  <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!selected || busy}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  <KeyRound size={15} className="mr-2" aria-hidden="true" />
                  {busy ? 'Updating password…' : 'Set new password'}
                </button>
                <p className="text-[11px] leading-relaxed text-muted">
                  The old password is replaced immediately and is never shown. The owner account cannot be reset
                  from this page.
                </p>
              </form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
