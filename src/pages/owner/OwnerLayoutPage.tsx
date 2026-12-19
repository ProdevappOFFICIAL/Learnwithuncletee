import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  LayoutDashboard,
  MonitorPlay,
  RotateCcw,
  Save,
} from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton } from '@/components/dashboard/DashboardUI';
import { apiDelete, apiGet, apiPut } from '@/lib/api';
import { portalForRole, type WebPageDefinition } from '@/data/pageRegistry';
import {
  ACCENT_HEX,
  DEFAULT_LAYOUT,
  SIDEBAR_BG,
  type LayoutConfig,
} from '@/lib/pageAccess';

interface LayoutOption {
  value: string;
  label: string;
}

interface LayoutProfileRow {
  id: string;
  scope: string;
  scopeKey: string;
  config: Partial<LayoutConfig>;
  effective: LayoutConfig;
  updatedAt: string;
}

interface LayoutsResponse {
  layouts: LayoutProfileRow[];
  defaults: LayoutConfig;
  options: {
    sidebarTones: LayoutOption[];
    accents: LayoutOption[];
    densities: LayoutOption[];
  };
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

const mergeSeed = (defaults: LayoutConfig, roleConfig: unknown, userConfig: unknown): LayoutConfig => {
  const role = roleConfig && typeof roleConfig === 'object' ? (roleConfig as Partial<LayoutConfig>) : {};
  const user = userConfig && typeof userConfig === 'object' ? (userConfig as Partial<LayoutConfig>) : {};
  return {
    ...defaults,
    ...role,
    ...user,
    hidden: [...(user.hidden ?? role.hidden ?? defaults.hidden ?? [])],
    order: [...(user.order ?? role.order ?? defaults.order ?? [])],
    labels: { ...(role.labels ?? {}), ...(user.labels ?? {}) },
  };
};

export const OwnerLayoutPage = () => {
  const qc = useQueryClient();
  const [scope, setScope] = useState<'ROLE' | 'USER'>('ROLE');
  const [roleKey, setRoleKey] = useState('ADMIN');
  const [userId, setUserId] = useState('');
  const [draft, setDraft] = useState<LayoutConfig>({ ...DEFAULT_LAYOUT });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const layouts = useQuery({
    queryKey: ['owner-layouts'],
    queryFn: async () => (await apiGet<LayoutsResponse>('/owner/layouts')).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const pages = useQuery({
    queryKey: ['owner-pages'],
    queryFn: async () => (await apiGet<WebPageDefinition[]>('/owner/pages')).data,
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
    () =>
      (users.data ?? [])
        .filter((u) => u.role !== 'OWNER')
        .sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name)),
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
  const defaults = layouts.data?.defaults ?? DEFAULT_LAYOUT;
  const options = layouts.data?.options;

  const roleConfig = layouts.data?.layouts.find(
    (row) => row.scope === 'ROLE' && row.scopeKey === targetRole,
  )?.config;
  const userConfig =
    scope === 'USER'
      ? layouts.data?.layouts.find((row) => row.scope === 'USER' && row.scopeKey === selectedUser?.id)?.config
      : undefined;

  useEffect(() => {
    if (!layouts.data) return;
    setDraft(mergeSeed(defaults, roleConfig, userConfig));
    // Re-seed when target or saved layout list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, layouts.data?.layouts]);

  const portalPages = useMemo(
    () => (pages.data ?? []).filter((p) => p.portal === portal),
    [pages.data, portal],
  );

  const orderedPages = useMemo(() => {
    const index = new Map(draft.order.map((key, i) => [key, i]));
    return portalPages
      .map((page, original) => ({ page, original }))
      .sort(
        (a, b) =>
          (index.get(a.page.pageKey) ?? Number.MAX_SAFE_INTEGER) -
            (index.get(b.page.pageKey) ?? Number.MAX_SAFE_INTEGER) || a.original - b.original,
      )
      .map((entry) => entry.page);
  }, [portalPages, draft.order]);

  const hiddenSet = new Set(draft.hidden);

  const toggleHidden = (pageKey: string) => {
    setDraft((prev) => ({
      ...prev,
      hidden: prev.hidden.includes(pageKey)
        ? prev.hidden.filter((key) => key !== pageKey)
        : [...prev.hidden, pageKey],
    }));
  };

  const movePage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedPages.length) return;
    const keys = orderedPages.map((page) => page.pageKey);
    [keys[index], keys[target]] = [keys[target], keys[index]];
    setDraft((prev) => ({ ...prev, order: keys }));
  };

  const setLabel = (pageKey: string, value: string) => {
    setDraft((prev) => {
      const labels = { ...prev.labels };
      if (value.trim()) labels[pageKey] = value.slice(0, 40);
      else delete labels[pageKey];
      return { ...prev, labels };
    });
  };

  const save = async () => {
    if (!scopeKey || !portal) {
      setError('Select a valid non-owner target first.');
      return;
    }
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      await apiPut('/owner/layouts', { scope, scopeKey, config: draft });
      await qc.invalidateQueries({ queryKey: ['owner-layouts'] });
      setNotice(
        `Layout saved for ${scope === 'ROLE' ? roleKey : selectedUser?.email}. It applies the next time the portal shell refreshes (within about a minute) or after reload.`,
      );
    } catch (err: any) {
      setError(err?.message ?? 'Could not save layout.');
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!scopeKey || !portal) return;
    const label = scope === 'ROLE' ? roleKey : selectedUser?.email;
    if (!window.confirm(`Reset the ${scope === 'ROLE' ? 'role' : 'account'} layout for ${label} back to inherited defaults?`)) return;
    setError(null);
    setNotice(null);
    setResetting(true);
    try {
      await apiDelete(`/owner/layouts?scope=${encodeURIComponent(scope)}&scopeKey=${encodeURIComponent(scopeKey)}`);
      await qc.invalidateQueries({ queryKey: ['owner-layouts'] });
      setNotice(`Layout reset for ${label}.`);
    } catch (err: any) {
      setError(err?.message ?? 'Could not reset layout.');
    } finally {
      setResetting(false);
    }
  };

  if (layouts.isPending || pages.isPending) return <LoadingSkeleton rows={6} />;
  if (layouts.isError || pages.isError) {
    return <ErrorState message="Could not load Layout Studio" onRetry={() => { void layouts.refetch(); void pages.refetch(); }} />;
  }

  const previewPages = orderedPages
    .filter((page) => !hiddenSet.has(page.pageKey))
    .map((page) => ({ ...page, displayLabel: draft.labels[page.pageKey]?.trim() || page.label }));
  const accentColor = ACCENT_HEX[draft.accent] ?? ACCENT_HEX.lime;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">God Mode</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">Layout Studio</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Redesign the sidebar for a role or one account: reorder pages, hide items, rename labels, switch tones and density, and add a portal banner. Changes are cosmetic shell styling; access rules are enforced separately in the Access Matrix.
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
        <CardHead title="Choose target" sub="Role layouts apply to everyone with that role; account layouts override them." />
        <div className="grid gap-3 p-5 md:grid-cols-3">
          <div>
            <p className={labelClass}>Scope</p>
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
          <div>
            <p className={labelClass}>Inheritance</p>
            <p className="mt-2 text-sm font-bold text-ink">
              {scope === 'ROLE'
                ? 'Role layout'
                : userConfig
                  ? 'Account layout overrides role'
                  : roleConfig
                    ? 'Inheriting role layout'
                    : 'Using built-in defaults'}
            </p>
            <p className="mt-1 text-xs text-muted">
              {portalPages.length} pages in {portal ? portal.toLowerCase() : 'this'} portal
            </p>
          </div>
        </div>
      </Card>

      {!portal ? (
        <EmptyState message="Owner layout is fixed. Choose an admin, member, teacher, student or parent target." />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <div className="space-y-6">
            <Card>
              <CardHead title="Appearance" sub="Safe presets only — no arbitrary CSS or scripts." />
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <label className={labelClass}>
                  Brand label
                  <input
                    value={draft.brandLabel}
                    onChange={(event) => setDraft((prev) => ({ ...prev, brandLabel: event.target.value }))}
                    placeholder="Learnwithuncletee"
                    maxLength={40}
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Portal banner text
                  <input
                    value={draft.bannerText}
                    onChange={(event) => setDraft((prev) => ({ ...prev, bannerText: event.target.value }))}
                    placeholder="Optional message above every page"
                    maxLength={160}
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Sidebar tone
                  <select
                    value={draft.sidebarTone}
                    onChange={(event) =>
                      setDraft((prev) => ({ ...prev, sidebarTone: event.target.value as LayoutConfig['sidebarTone'] }))
                    }
                    className={inputClass}
                  >
                    {(options?.sidebarTones ?? []).map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Accent colour
                  <select
                    value={draft.accent}
                    onChange={(event) =>
                      setDraft((prev) => ({ ...prev, accent: event.target.value as LayoutConfig['accent'] }))
                    }
                    className={inputClass}
                  >
                    {(options?.accents ?? []).map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Navigation density
                  <select
                    value={draft.density}
                    onChange={(event) =>
                      setDraft((prev) => ({ ...prev, density: event.target.value as LayoutConfig['density'] }))
                    }
                    className={inputClass}
                  >
                    {(options?.densities ?? []).map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-wrap items-end gap-3">
                  {[
                    { key: 'collapsed' as const, label: 'Collapsed sidebar' },
                    { key: 'showSearch' as const, label: 'Show sidebar search' },
                    { key: 'rounded' as const, label: 'Rounded rows' },
                  ].map((toggle) => (
                    <label key={toggle.key} className="flex cursor-pointer items-center gap-2 rounded border border-line bg-cream px-3 py-2 text-xs font-bold">
                      <input
                        type="checkbox"
                        checked={Boolean(draft[toggle.key])}
                        onChange={(event) =>
                          setDraft((prev) => ({ ...prev, [toggle.key]: event.target.checked }))
                        }
                        className="h-4 w-4"
                      />
                      {toggle.label}
                    </label>
                  ))}
                </div>
              </div>
            </Card>

            <Card>
              <CardHead
                title="Sidebar pages"
                sub="Reorder with the arrows, rename labels, or hide items from the sidebar. Hidden items stay accessible if the page itself is allowed."
              />
              {orderedPages.length === 0 ? (
                <div className="p-5"><EmptyState message="No pages registered for this portal." /></div>
              ) : (
                <ul className="divide-y divide-line">
                  {orderedPages.map((page, index) => {
                    const hidden = hiddenSet.has(page.pageKey);
                    return (
                      <li key={page.pageKey} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${hidden ? 'bg-cream/70' : ''}`}>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => movePage(index, -1)}
                            disabled={index === 0}
                            aria-label={`Move ${page.label} up`}
                            className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50 disabled:opacity-30"
                          >
                            <ArrowUp size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePage(index, 1)}
                            disabled={index === orderedPages.length - 1}
                            aria-label={`Move ${page.label} down`}
                            className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50 disabled:opacity-30"
                          >
                            <ArrowDown size={14} aria-hidden="true" />
                          </button>
                        </div>
                        <div className="min-w-[150px] flex-1">
                          <p className={`text-sm font-bold ${hidden ? 'text-muted line-through' : 'text-ink'}`}>{page.label}</p>
                          <p className="truncate font-mono text-[10px] text-muted">{page.path}</p>
                        </div>
                        <input
                          value={draft.labels[page.pageKey] ?? ''}
                          onChange={(event) => setLabel(page.pageKey, event.target.value)}
                          placeholder={`Rename: ${page.label}`}
                          maxLength={40}
                          aria-label={`Custom label for ${page.label}`}
                          className="min-h-10 w-44 rounded border border-line bg-white px-3 text-xs outline-none focus:border-brand-500"
                        />
                        <button
                          type="button"
                          onClick={() => toggleHidden(page.pageKey)}
                          aria-pressed={hidden}
                          className={`inline-flex min-h-10 items-center gap-1.5 rounded border px-3 text-xs font-bold ${
                            hidden
                              ? 'border-line text-muted hover:text-ink'
                              : 'border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100'
                          }`}
                        >
                          {hidden ? <EyeOff size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
                          {hidden ? 'Hidden' : 'Visible'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
            <Card>
              <CardHead title="Live preview" sub="Approximate view of the sidebar for this target." />
              <div className="p-4">
                {draft.bannerText && (
                  <div className="mb-3 rounded border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">
                    {draft.bannerText}
                  </div>
                )}
                <div
                  className="overflow-hidden rounded-lg border border-white/10 shadow-lg"
                  style={{ backgroundColor: SIDEBAR_BG[draft.sidebarTone] ?? SIDEBAR_BG.default }}
                >
                  <div className="flex items-center gap-2.5 px-4 pb-3 pt-4 text-white">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-brand-900"
                      style={{ backgroundColor: accentColor }}
                    >
                      <LayoutDashboard size={15} aria-hidden="true" />
                    </span>
                    <span className="truncate font-display text-sm font-extrabold">
                      {draft.brandLabel || 'Learnwithuncletee'}
                    </span>
                  </div>
                  {draft.showSearch && (
                    <div className="mx-3 mb-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white/45">
                      Find
                    </div>
                  )}
                  <div className="max-h-[360px] space-y-0.5 overflow-y-auto px-3 pb-3">
                    {previewPages.length === 0 ? (
                      <p className="px-2 py-4 text-center text-xs text-white/45">All sidebar items are hidden.</p>
                    ) : (
                      previewPages.map((page, index) => (
                        <div
                          key={page.pageKey}
                          className={`flex items-center gap-2.5 rounded-md px-3 text-white/65 ${
                            draft.density === 'compact' ? 'py-1.5 text-[11px]' : 'py-2.5 text-xs'
                          } ${draft.rounded ? '' : 'rounded-none'} ${index === 0 ? 'bg-white/[0.12] text-white' : ''}`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: index === 0 ? accentColor : 'rgba(255,255,255,.35)' }}
                          />
                          <span className="truncate">{page.displayLabel}</span>
                        </div>
                      ))
                    )}
                  </div>
                  {draft.collapsed && (
                    <p className="border-t border-white/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-wide text-white/40">
                      Collapsed by default on desktop
                    </p>
                  )}
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
                  <MonitorPlay size={12} aria-hidden="true" />
                  Hidden in layout: {draft.hidden.filter((key) => portalPages.some((p) => p.pageKey === key)).length} page(s)
                  {scope === 'USER' && !userConfig ? ' · currently inheriting role layout' : ''}
                </p>
              </div>
            </Card>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                <Save size={15} aria-hidden="true" /> {saving ? 'Saving…' : 'Save layout'}
              </button>
              <button
                type="button"
                onClick={() => void reset()}
                disabled={resetting}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-line bg-white px-4 text-sm font-bold text-muted hover:text-ink disabled:opacity-60"
              >
                <RotateCcw size={15} aria-hidden="true" /> {resetting ? 'Resetting…' : 'Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
