import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, LockKeyhole, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Pill } from '@/components/dashboard/DashboardUI';
import { apiDelete, apiGet, apiPost } from '@/lib/api';
import { portalForRole } from '@/data/pageRegistry';

interface GateRow {
  id: string;
  scope: string;
  scopeKey: string;
  pageKey: string;
  pageLabel: string;
  isLoginGate: boolean;
  unlockMinutes: number;
  enabled: boolean;
  hasPassword: boolean;
  activeUnlocks: number;
  updatedAt: string;
}

interface PageOption {
  pageKey: string;
  label: string;
  portal: string;
}

interface OwnerUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

const ACCESS_ROLES = ['ADMIN', 'MEMBER', 'TEACHER', 'STUDENT', 'PARENT'];
const inputClass =
  'mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';
const labelClass = 'block text-xs font-bold uppercase tracking-wide text-muted';

export const OwnerLocksPage = () => {
  const qc = useQueryClient();
  const locks = useQuery({
    queryKey: ['owner-locks'],
    queryFn: async () => (await apiGet<{ gates: GateRow[]; pageOptions: PageOption[] }>('/owner/locks')).data,
    retry: false,
  });
  const users = useQuery({
    queryKey: ['owner-users', 'all'],
    queryFn: async () => (await apiGet<OwnerUser[]>('/owner/users')).data,
    retry: false,
  });

  const selectableUsers = useMemo(
    () =>
      (users.data ?? [])
        .filter((u) => u.role !== 'OWNER')
        .sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name)),
    [users.data],
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [scope, setScope] = useState<'ROLE' | 'USER'>('ROLE');
  const [roleKey, setRoleKey] = useState('ADMIN');
  const [userId, setUserId] = useState('');
  const [pageKey, setPageKey] = useState('__login__');
  const [password, setPassword] = useState('');
  const [unlockMinutes, setUnlockMinutes] = useState('30');
  const [enabled, setEnabled] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId && selectableUsers.length) setUserId(selectableUsers[0].id);
  }, [selectableUsers, userId]);

  const selectedUser = selectableUsers.find((u) => u.id === userId) ?? null;
  const targetRole = scope === 'ROLE' ? roleKey : selectedUser?.role ?? '';
  const targetPortal = targetRole ? portalForRole(targetRole) : null;
  const scopeKey = scope === 'ROLE' ? roleKey : userId;

  const pageOptions = useMemo(() => {
    const all = locks.data?.pageOptions ?? [];
    return all.filter((option) => option.pageKey === '__login__' || option.portal === targetPortal);
  }, [locks.data?.pageOptions, targetPortal]);

  useEffect(() => {
    if (!pageOptions.some((option) => option.pageKey === pageKey)) {
      setPageKey(pageOptions[0]?.pageKey ?? '__login__');
    }
  }, [pageOptions, pageKey]);

  const isLoginGate = pageKey === '__login__';

  const resetForm = () => {
    setEditingId(null);
    setScope('ROLE');
    setRoleKey('ADMIN');
    setPageKey('__login__');
    setPassword('');
    setUnlockMinutes('30');
    setEnabled(true);
    setError(null);
  };

  const editGate = (gate: GateRow) => {
    setEditingId(gate.id);
    setScope(gate.scope === 'USER' ? 'USER' : 'ROLE');
    if (gate.scope === 'USER') setUserId(gate.scopeKey);
    else setRoleKey(gate.scopeKey);
    setPageKey(gate.pageKey);
    setPassword('');
    setUnlockMinutes(String(gate.unlockMinutes));
    setEnabled(gate.enabled);
    setNotice(null);
    setError(null);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!scopeKey) {
      setError('Choose a target role or account.');
      return;
    }
    if (!editingId && password.length < 4) {
      setError('Set a gate password of at least 4 characters.');
      return;
    }
    if (password && password.length < 4) {
      setError('Gate password must be at least 4 characters.');
      return;
    }
    const minutes = Number(unlockMinutes);
    if (!isLoginGate && (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)) {
      setError('Unlock duration must be between 1 and 1440 minutes.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiPost<GateRow>('/owner/locks', {
        scope,
        scopeKey,
        pageKey,
        ...(password ? { password } : {}),
        unlockMinutes: isLoginGate ? 30 : minutes,
        enabled,
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['owner-locks'] }),
        qc.invalidateQueries({ queryKey: ['owner-overview'] }),
      ]);
      setNotice(
        `${editingId ? 'Updated' : 'Created'} ${res.data.isLoginGate ? 'sign-in gate' : `page lock on "${res.data.pageLabel}"`} for ${scope === 'ROLE' ? scopeKey : selectedUser?.email ?? scopeKey}.`,
      );
      setEditingId(res.data.id);
      setPassword('');
    } catch (err: any) {
      setError(err?.message ?? 'Could not save the lock.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (gate: GateRow) => {
    if (!window.confirm(`Delete the ${gate.isLoginGate ? 'sign-in gate' : `lock on "${gate.pageLabel}"`} for ${gate.scope === 'ROLE' ? gate.scopeKey : gate.scopeKey}? Any active unlocks are revoked.`)) return;
    setBusyId(gate.id);
    setError(null);
    setNotice(null);
    try {
      await apiDelete(`/owner/locks/${gate.id}`);
      await qc.invalidateQueries({ queryKey: ['owner-locks'] });
      if (editingId === gate.id) resetForm();
      setNotice('Lock removed.');
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete the lock.');
    } finally {
      setBusyId(null);
    }
  };

  const relock = async (gate: GateRow) => {
    if (!window.confirm(`Re-lock "${gate.pageLabel}" now? Every active unlock for this target will be revoked immediately.`)) return;
    setBusyId(gate.id);
    setError(null);
    setNotice(null);
    try {
      const res = await apiPost<{ unlocksRemoved: number }>(`/owner/locks/${gate.id}/relock`, {});
      await qc.invalidateQueries({ queryKey: ['owner-locks'] });
      setNotice(`Re-locked. ${res.data.unlocksRemoved} active unlock(s) revoked.`);
    } catch (err: any) {
      setError(err?.message ?? 'Could not re-lock the page.');
    } finally {
      setBusyId(null);
    }
  };

  if (locks.isPending) return <LoadingSkeleton rows={6} />;
  if (locks.isError) return <ErrorState message="Could not load locks and gates" onRetry={() => locks.refetch()} />;

  const gates = locks.data?.gates ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">God Mode</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Locks & gates</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Add an owner-set password before an account can finish signing in, or lock an individual page behind a password. Passwords are bcrypt-hashed and never shown again. Page unlocks last for the configured minutes on that device only.
        </p>
      </div>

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

      <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
        <Card className="h-fit">
          <CardHead
            title={editingId ? 'Edit lock' : 'Create a lock'}
            sub={editingId ? 'Change target, duration, status or password.' : 'Apply a sign-in gate or page lock to a role or one account.'}
          />
          <form onSubmit={save} className="space-y-4 p-5">
            <div>
              <p className={labelClass}>Apply to</p>
              <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-line bg-cream p-1">
                {(['ROLE', 'USER'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setScope(value)}
                    className={`min-h-10 rounded-md text-sm font-bold ${
                      scope === value ? 'bg-brand-900 text-white' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {value === 'ROLE' ? 'Whole role' : 'One account'}
                  </button>
                ))}
              </div>
            </div>

            {scope === 'ROLE' ? (
              <label className={labelClass}>
                Role
                <select value={roleKey} onChange={(event) => setRoleKey(event.target.value)} className={inputClass}>
                  {ACCESS_ROLES.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </label>
            ) : (
              <label className={labelClass}>
                Account
                <select value={userId} onChange={(event) => setUserId(event.target.value)} className={inputClass}>
                  {selectableUsers.length === 0 && <option value="">No non-owner accounts found</option>}
                  {selectableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} · {u.role} · {u.email}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className={labelClass}>
              Lock target
              <select value={pageKey} onChange={(event) => setPageKey(event.target.value)} className={inputClass}>
                {pageOptions.map((option) => (
                  <option key={option.pageKey} value={option.pageKey}>{option.label}</option>
                ))}
              </select>
            </label>

            <div className="rounded border border-brand-100 bg-brand-50/60 px-3 py-2.5 text-xs leading-relaxed text-brand-900">
              {isLoginGate ? (
                <>
                  <strong>Sign-in gate:</strong> after the normal password succeeds, the user sees a second password prompt before any session is created. Unlock minutes do not apply to sign-in gates.
                </>
              ) : (
                <>
                  <strong>Page lock:</strong> opening this page or calling its APIs requires the page password. Once unlocked, access lasts for the configured minutes on that session.
                </>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>
                Gate password {editingId ? '(optional)' : ''}
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={4}
                  maxLength={128}
                  required={!editingId}
                  placeholder={editingId ? 'Leave blank to keep current' : 'At least 4 characters'}
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Unlock duration (minutes)
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={unlockMinutes}
                  onChange={(event) => setUnlockMinutes(event.target.value)}
                  disabled={isLoginGate}
                  className={`${inputClass} disabled:bg-cream disabled:text-muted`}
                />
              </label>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded border border-line bg-cream px-3 py-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
                className="h-4 w-4"
              />
              Lock is active (uncheck to keep the rule but temporarily disable it)
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving || !scopeKey}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {editingId ? <Save size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                {saving ? 'Saving…' : editingId ? 'Update lock' : 'Create lock'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-line bg-white px-4 text-sm font-bold text-muted hover:text-ink"
              >
                <RotateCcw size={15} aria-hidden="true" /> New
              </button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHead title="Active locks & gates" sub="Every configured gate for this school." />
          {gates.length === 0 ? (
            <div className="p-5">
              <EmptyState message="No sign-in gates or page locks yet. Create one on the left." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="bg-brand-50/60 text-[11px] uppercase tracking-widest text-brand-700">
                    <th className="border-b border-line px-4 py-3">Target</th>
                    <th className="border-b border-line px-4 py-3">Lock</th>
                    <th className="border-b border-line px-4 py-3">Duration</th>
                    <th className="border-b border-line px-4 py-3">Unlocks</th>
                    <th className="border-b border-line px-4 py-3">Status</th>
                    <th className="border-b border-line px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {gates.map((gate) => {
                    const rowBusy = busyId === gate.id;
                    const targetUser = selectableUsers.find((u) => u.id === gate.scopeKey);
                    const targetLabel =
                      gate.scope === 'ROLE'
                        ? gate.scopeKey
                        : targetUser
                          ? `${targetUser.name} (${targetUser.role})`
                          : gate.scopeKey;
                    return (
                      <tr key={gate.id} className={`hover:bg-cream/50 ${editingId === gate.id ? 'bg-brand-50/40' : ''}`}>
                        <td className="border-b border-line px-4 py-3">
                          <p className="text-xs font-extrabold">{targetLabel}</p>
                          <p className="text-[10px] text-muted">{gate.scope === 'ROLE' ? 'Role-wide' : targetUser?.email ?? 'Account'}</p>
                        </td>
                        <td className="border-b border-line px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {gate.isLoginGate ? (
                              <Pill tone="violet">Sign-in gate</Pill>
                            ) : (
                              <Pill tone="amber">Page lock</Pill>
                            )}
                          </div>
                          {!gate.isLoginGate && <p className="mt-1 text-[11px] text-muted">{gate.pageLabel}</p>}
                        </td>
                        <td className="border-b border-line px-4 py-3 text-xs text-muted">
                          {gate.isLoginGate ? '—' : `${gate.unlockMinutes} min`}
                        </td>
                        <td className="border-b border-line px-4 py-3 text-xs font-bold text-ink">
                          {gate.isLoginGate ? '—' : gate.activeUnlocks}
                        </td>
                        <td className="border-b border-line px-4 py-3">
                          <Pill tone={gate.enabled ? 'emerald' : 'ink'}>{gate.enabled ? 'Active' : 'Disabled'}</Pill>
                        </td>
                        <td className="border-b border-line px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => editGate(gate)}
                              className="inline-flex items-center gap-1 rounded border border-line px-2 py-1.5 text-[11px] font-bold text-brand-800 hover:bg-brand-50"
                            >
                              <KeyRound size={11} aria-hidden="true" /> Edit
                            </button>
                            {!gate.isLoginGate && (
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={() => void relock(gate)}
                                className="inline-flex items-center gap-1 rounded border border-line px-2 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                              >
                                <LockKeyhole size={11} aria-hidden="true" /> Re-lock
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => void remove(gate)}
                              className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2 size={11} aria-hidden="true" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-line bg-brand-50/60 px-5 py-3 text-xs text-muted">
            Owner accounts cannot be gated. A user-specific lock overrides a role lock for the same page.
          </p>
        </Card>
      </div>
    </div>
  );
};
