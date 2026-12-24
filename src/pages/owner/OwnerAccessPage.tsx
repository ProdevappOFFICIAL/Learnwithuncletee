import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, RotateCcw, Save, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Pill } from '@/components/dashboard/DashboardUI';
import { apiGet, apiPut } from '@/lib/api';
import { portalForRole } from '@/data/pageRegistry';

interface ApiPageDef {
  pageKey: string;
  portal: 'ADMIN' | 'STUDENT' | 'TEACHER';
  group: string;
  label: string;
  path: string;
  defaultRoles: string[];
  permission?: string;
  sensitive?: boolean;
}

interface AccessRule {
  id: string;
  scope: string;
  scopeKey: string;
  pageKey: string;
  mode: 'ALLOW' | 'DENY';
  updatedAt: string;
}

interface OwnerUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

type UiMode = 'INHERIT' | 'ALLOW' | 'DENY';

const ACCESS_ROLES = ['ADMIN', 'MEMBER', 'TEACHER', 'STUDENT', 'PARENT'];
const inputClass =
  'min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';
const portalLabel: Record<string, string> = {
  ADMIN: 'Admin / Member portal',
  STUDENT: 'Student / Parent portal',
  TEACHER: 'Teacher portal',
};
// These member pages follow the assigned member status unless an owner rule
// explicitly allows or denies them.
const MEMBER_STATUS_PAGES = new Set(['admin.finance.payments', 'admin.attendance']);

export const OwnerAccessPage = () => {
  const qc = useQueryClient();
  const [scope, setScope] = useState<'ROLE' | 'USER'>('ROLE');
  const [roleKey, setRoleKey] = useState('ADMIN');
  const [userId, setUserId] = useState('');
  const [search, setSearch] = useState('');
  const [modes, setModes] = useState<Record<string, UiMode>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const access = useQuery({
    queryKey: ['owner-access'],
    queryFn: async () => (await apiGet<{ pages: ApiPageDef[]; rules: AccessRule[] }>('/owner/access')).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const users = useQuery({
    queryKey: ['owner-users', 'all'],
    queryFn: async () => (await apiGet<OwnerUser[]>('/owner/users')).data,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const selectableUsers = useMemo(
    () => (users.data ?? []).filter((u) => u.role !== 'OWNER').sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name)),
    [users.data],
  );
  useEffect(() => {
    if (!userId && selectableUsers.length) setUserId(selectableUsers[0].id);
  }, [selectableUsers, userId]);

  const selectedUser = selectableUsers.find((u) => u.id === userId) ?? null;
  const scopeKey = scope === 'ROLE' ? roleKey : userId;
  const targetRole = scope === 'ROLE' ? roleKey : selectedUser?.role ?? '';
  const portal = targetRole ? portalForRole(targetRole) : null;
  const targetKey = `${scope}:${scopeKey}:${targetRole}`;

  const pages = useMemo(
    () => (access.data?.pages ?? []).filter((p) => p.portal === portal),
    [access.data?.pages, portal],
  );

  const targetRules = useMemo(() => {
    const map: Record<string, UiMode> = {};
    for (const rule of access.data?.rules ?? []) {
      if (rule.scope === scope && rule.scopeKey === scopeKey) map[rule.pageKey] = rule.mode;
    }
    return map;
  }, [access.data?.rules, scope, scopeKey]);

  useEffect(() => {
    const next: Record<string, UiMode> = {};
    for (const page of pages) next[page.pageKey] = targetRules[page.pageKey] ?? 'INHERIT';
    setModes(next);
    // Reset only when target or rule list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, access.data?.rules]);

  const defaultAllowed = (page: ApiPageDef) => Boolean(targetRole && page.defaultRoles.includes(targetRole));

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = pages.filter(
      (p) =>
        !q ||
        p.label.toLowerCase().includes(q) ||
        p.path.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q),
    );
    const map = new Map<string, ApiPageDef[]>();
    for (const page of filtered) {
      const list = map.get(page.group) ?? [];
      list.push(page);
      map.set(page.group, list);
    }
    return [...map.entries()];
  }, [pages, search]);

  const counts = useMemo(() => {
    let allow = 0;
    let deny = 0;
    let custom = 0;
    for (const page of pages) {
      const mode = modes[page.pageKey] ?? 'INHERIT';
      if (mode === 'ALLOW') allow += 1;
      else if (mode === 'DENY') deny += 1;
      if (mode !== 'INHERIT') custom += 1;
    }
    return { allow, deny, custom, total: pages.length };
  }, [pages, modes]);

  const dirty = useMemo(
    () => pages.some((page) => (modes[page.pageKey] ?? 'INHERIT') !== (targetRules[page.pageKey] ?? 'INHERIT')),
    [pages, modes, targetRules],
  );

  const setAll = (mode: UiMode) => {
    const next: Record<string, UiMode> = {};
    for (const page of pages) next[page.pageKey] = mode;
    setModes(next);
  };

  const save = async () => {
    if (!scopeKey || !portal || !pages.length) {
      setError('Select a valid non-owner target first.');
      return;
    }
    setError(null);
    setNotice(null);
    if (counts.custom > 0 && !window.confirm(`Save ${scope === 'ROLE' ? roleKey : selectedUser?.email} access rules?\n\n${counts.allow} explicitly allowed, ${counts.deny} explicitly denied, ${counts.total - counts.custom} at role default.`)) {
      return;
    }
    setSaving(true);
    try {
      const updates = pages.map((page) => ({
        pageKey: page.pageKey,
        mode: modes[page.pageKey] ?? 'INHERIT',
      }));
      const res = await apiPut<{ allowedCount: number; deniedCount: number; resetCount: number }>('/owner/access', {
        scope,
        scopeKey,
        updates,
      });
      setNotice(
        `Access saved for ${scope === 'ROLE' ? roleKey : selectedUser?.email}: ${res.data.allowedCount} allowed, ${res.data.deniedCount} denied, ${res.data.resetCount} reset.`,
      );
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['owner-access'] }),
        qc.invalidateQueries({ queryKey: ['owner-overview'] }),
      ]);
    } catch (err: any) {
      setError(err?.message ?? 'Could not save access rules.');
    } finally {
      setSaving(false);
    }
  };

  if (access.isPending) return <LoadingSkeleton rows={6} />;
  if (access.isError) return <ErrorState message="Could not load the access matrix" onRetry={() => access.refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">God Mode</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Page access matrix</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Check every admin, student, parent and teacher page and choose whether it is visible. A user rule beats a role rule; page-level access is enforced in both the sidebar and the API. Layout hiding is cosmetic and lives in Layout Studio.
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

      <Card>
        <CardHead title="Choose target" sub="Pick a whole role or one specific account. Owner access is always full and cannot be restricted." />
        <div className="grid gap-3 p-5 md:grid-cols-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Scope</p>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-line bg-cream p-1">
              {(['ROLE', 'USER'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setScope(value);
                    setNotice(null);
                    setError(null);
                  }}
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
            <label className="text-sm font-semibold">
              Role
              <select value={roleKey} onChange={(event) => setRoleKey(event.target.value)} className={`${inputClass} mt-2`}>
                {ACCESS_ROLES.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="text-sm font-semibold">
              Account
              <select value={userId} onChange={(event) => setUserId(event.target.value)} className={`${inputClass} mt-2`}>
                {selectableUsers.length === 0 && <option value="">No non-owner accounts found</option>}
                {selectableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {u.role} · {u.email}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Portal</p>
            <p className="mt-3 text-sm font-bold text-ink">{portal ? portalLabel[portal] : 'Owner account — protected'}</p>
            <p className="mt-1 text-xs text-muted">
              {counts.total} pages · {counts.allow} allowed · {counts.deny} denied
            </p>
          </div>
        </div>
      </Card>

      {!portal ? (
        <EmptyState message="Owner access is always unrestricted. Choose an admin, teacher, member, student or parent target." />
      ) : (
        <Card>
          <CardHead
            title={`Pages for ${scope === 'ROLE' ? roleKey : selectedUser?.name ?? 'account'}`}
            sub="Default follows the role's built-in visibility. Allow / Deny overrides it."
          />
          {targetRole === 'MEMBER' && (
            <p className="border-b border-line bg-brand-50/60 px-5 py-3 text-xs leading-relaxed text-muted">
              Member access is status-driven: every member gets <strong className="text-ink">Dashboard</strong>;{' '}
              <strong className="text-ink">Bursar</strong> adds Payments &amp; Transactions;{' '}
              <strong className="text-ink">Secretary</strong> adds Attendance. Explicit Allow / Deny here
              overrides that status baseline. Assign or remove member statuses on the Statuses page.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-4">
            <div className="relative min-w-[220px] flex-1">
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Find a page…"
                aria-label="Search pages"
                className={`${inputClass} pl-9`}
              />
            </div>
            <button type="button" onClick={() => setAll('ALLOW')} className="min-h-11 rounded border border-emerald-200 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
              Allow all
            </button>
            <button type="button" onClick={() => setAll('DENY')} className="min-h-11 rounded border border-rose-200 px-3 text-xs font-bold text-rose-700 hover:bg-rose-50">
              Deny all
            </button>
            <button type="button" onClick={() => setAll('INHERIT')} className="inline-flex min-h-11 items-center gap-1.5 rounded border border-line px-3 text-xs font-bold text-muted hover:text-ink">
              <RotateCcw size={13} aria-hidden="true" /> Reset all
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || !dirty}
              className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <Save size={14} aria-hidden="true" /> {saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
            </button>
          </div>

          {grouped.length === 0 ? (
            <div className="p-5"><EmptyState message="No pages match your search." /></div>
          ) : (
            <div className="divide-y divide-line">
              {grouped.map(([group, list]) => (
                <section key={group}>
                  <div className="flex items-center justify-between bg-brand-50/60 px-5 py-2.5">
                    <h3 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-700">{group}</h3>
                    <span className="text-[10px] font-bold text-muted">{list.length} pages</span>
                  </div>
                  <ul className="divide-y divide-line/70">
                    {list.map((page) => {
                      const mode = modes[page.pageKey] ?? 'INHERIT';
                      const fallback = defaultAllowed(page);
                      const statusDriven =
                        targetRole === 'MEMBER' && MEMBER_STATUS_PAGES.has(page.pageKey);
                      return (
                        <li key={page.pageKey} className="flex flex-wrap items-center gap-3 px-5 py-3">
                          <div className="min-w-[220px] flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-ink">{page.label}</span>
                              {page.sensitive && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-700">
                                  <ShieldAlert size={10} aria-hidden="true" /> Sensitive
                                </span>
                              )}
                              {mode === 'INHERIT' ? (
                                statusDriven ? (
                                  <Pill tone="sky">Status-based</Pill>
                                ) : (
                                  <Pill tone={fallback ? 'emerald' : 'ink'}>
                                    {fallback ? 'Default: visible' : 'Default: hidden'}
                                  </Pill>
                                )
                              ) : mode === 'ALLOW' ? (
                                <Pill tone="sky">Allowed</Pill>
                              ) : (
                                <Pill tone="rose">Denied</Pill>
                              )}
                            </div>
                            <p className="mt-0.5 truncate font-mono text-[10px] text-muted">{page.path}</p>
                          </div>
                          <div className="inline-flex overflow-hidden rounded-lg border border-line bg-cream p-0.5" role="group" aria-label={`Access for ${page.label}`}>
                            {(['INHERIT', 'ALLOW', 'DENY'] as const).map((value) => {
                              const active = mode === value;
                              const Icon = value === 'INHERIT' ? RotateCcw : value === 'ALLOW' ? Eye : EyeOff;
                              return (
                                <button
                                  key={value}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => setModes((prev) => ({ ...prev, [page.pageKey]: value }))}
                                  className={`inline-flex min-h-9 items-center gap-1.5 px-2.5 text-[11px] font-bold transition-colors ${
                                    active
                                      ? value === 'ALLOW'
                                        ? 'rounded-md bg-emerald-600 text-white'
                                        : value === 'DENY'
                                          ? 'rounded-md bg-rose-600 text-white'
                                          : 'rounded-md bg-brand-900 text-white'
                                      : 'text-muted hover:text-ink'
                                  }`}
                                >
                                  <Icon size={12} aria-hidden="true" />
                                  {value === 'INHERIT' ? 'Default' : value === 'ALLOW' ? 'Allow' : 'Deny'}
                                </button>
                              );
                            })}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
          <p className="flex items-center gap-2 border-t border-line bg-brand-50/60 px-5 py-3 text-xs text-muted">
            <ShieldCheck size={13} aria-hidden="true" />
            Denied pages are removed from the sidebar and blocked on both the page route and mapped API endpoints. Rules take effect on the user's next session refresh (within about a minute).
          </p>
        </Card>
      )}
    </div>
  );
};
