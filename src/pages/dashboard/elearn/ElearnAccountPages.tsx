import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { useElearnStaff } from '@/elearning/auth/ElearnAuthContext';
import {
  btnGhost,
  btnPrimary,
  ErrorBanner,
  Field,
  FilterTabs,
  inputCls,
  PageHeader,
  SearchField,
  SlideOver,
  StatusPill,
} from '@/components/elearn-admin/ElearnAdminUI';
import { ElearnBulkBar, ElearnPager, useElearnPagedList } from '@/components/elearn-admin/ElearnListUI';
import { TablePageSkeleton } from '@/components/ui/PageSkeletons';

type AccountRole = 'ADMIN' | 'MEMBER' | 'STUDENT';

const ROLE_CONFIG: Record<
  AccountRole,
  { title: string; singular: string; description: string; endpoint: string }
> = {
  ADMIN: {
    title: 'Elearn Admins',
    singular: 'admin',
    description:
      'Administrators have full access to every admin section. School admins are auto-linked when they open this workspace from the school dashboard; you can also add native admins here.',
    endpoint: '/accounts/admins',
  },
  MEMBER: {
    title: 'Members',
    singular: 'member',
    description:
      'Members (teachers and contributors) are created here and never from public signup. Use “Access” to choose exactly which sections each member can open — until you assign access, they see nothing.',
    endpoint: '/accounts/members',
  },
  STUDENT: {
    title: 'Students',
    singular: 'student',
    description:
      'Students sign up on the public Elearning site and study there — they have no admin access. Approve pending signups, suspend accounts or reset passwords here.',
    endpoint: '/accounts/students',
  },
};

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

const PRESETS: Array<{ label: string; keys: string[] }> = [
  {
    label: 'Content Editor',
    keys: ['dashboard.view', 'content.subjects', 'content.topics', 'content.lessons', 'content.videos', 'content.news', 'assessments.questions'],
  },
  {
    label: 'Q&A Moderator',
    keys: ['dashboard.view', 'community.qa', 'community.leaderboard'],
  },
  {
    label: 'Exams Assistant',
    keys: ['dashboard.view', 'assessments.questions', 'assessments.practice', 'assessments.attempts'],
  },
];

export const ElearnAccountsPage = ({ role }: { role: AccountRole }) => {
  const config = ROLE_CONFIG[role];
  const { user: currentStaff } = useElearnStaff();
  const currentUserId = (currentStaff as any)?.id;
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const list = useElearnPagedList<any>(
    ['elearn-accounts', role, query, statusFilter],
    config.endpoint,
    { q: query || undefined, status: statusFilter === 'ALL' ? undefined : statusFilter },
    { initialLimit: 10 },
  );
  const reload = list.invalidate;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    status: 'ACTIVE',
    role: role as AccountRole,
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Member access drawer state
  const [catalog, setCatalog] = useState<any[]>([]);
  const [assignable, setAssignable] = useState<string[]>([]);
  const [accessMember, setAccessMember] = useState<any | null>(null);
  const [accessChecked, setAccessChecked] = useState<string[]>([]);
  const [accessSaving, setAccessSaving] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    if (role !== 'MEMBER') return;
    elearnApi
      .get<{ permissions: any[]; memberAssignable: string[] }>('staff', '/permissions')
      .then((res) => {
        setCatalog(res.data.permissions ?? []);
        setAssignable(res.data.memberAssignable ?? []);
      })
      .catch(() => {});
  }, [role]);

  useEffect(() => {
    setSearchInput('');
    setQuery('');
    setStatusFilter('ALL');
    setSelected(new Set());
    setNotice(null);
  }, [role]);

  const toggleSelected = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const selectableRows = list.rows.filter((account: any) => account.id !== currentUserId);
  const allSelected = selectableRows.length > 0 && selectableRows.every((account: any) => selected.has(account.id));
  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(selectableRows.map((account: any) => account.id)));
  };
  const runBulk = async (action: 'activate' | 'approve' | 'suspend' | 'delete') => {
    if (selected.size === 0) return;
    if (action === 'delete' && !window.confirm(`Delete ${selected.size} selected ${config.singular}(s)? This cannot be undone. Your own account and the last admin are protected.`)) return;
    if (action === 'suspend' && !window.confirm(`Suspend ${selected.size} selected ${config.singular}(s)? They will be signed out everywhere.`)) return;
    setBulkBusy(true);
    setNotice(null);
    try {
      const res = await elearnApi.post<any>('staff', `${config.endpoint}/bulk`, { ids: [...selected], action });
      const succeeded = res.data?.succeeded?.length ?? 0;
      const failed: Array<{ id: string; message: string }> = res.data?.failed ?? [];
      if (failed.length) {
        setNotice(`${succeeded} updated · ${failed.length} skipped (${failed[0]?.message ?? 'not allowed'}).`);
      } else {
        setNotice(`${succeeded} ${config.singular}(s) updated.`);
      }
      setSelected(new Set());
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Bulk action failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', email: '', password: '', status: 'ACTIVE', role });
    setFormError(null);
    setOpen(true);
  };

  const openEdit = (account: any) => {
    setEditing(account);
    setForm({
      name: account.name ?? '',
      email: account.email ?? '',
      password: '',
      status: account.status ?? 'ACTIVE',
      role: account.role ?? role,
    });
    setFormError(null);
    setOpen(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.name.trim()) return setFormError('Name is required.');
    if (!form.email.trim()) return setFormError('Email is required.');
    if (!editing && form.password.length < 8) return setFormError('Password must be at least 8 characters for a new account.');
    if (form.password && form.password.length < 8) return setFormError('Password must be at least 8 characters.');
    setSaving(true);
    try {
      if (editing) {
        const payload: any = {
          name: form.name,
          email: form.email,
          status: form.status,
          role: form.role,
        };
        await elearnApi.patch('staff', `/accounts/${editing.id}`, payload);
        if (form.password) {
          await elearnApi.post('staff', `/accounts/${editing.id}/reset-password`, { password: form.password });
        }
      } else {
        const payload: any = {
          name: form.name,
          email: form.email,
          password: form.password,
        };
        if (role === 'STUDENT') payload.status = form.status;
        await elearnApi.post('staff', config.endpoint, payload);
      }
      setOpen(false);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save account.');
    } finally {
      setSaving(false);
    }
  };

  const quickStatus = async (account: any, status: string) => {
    setBusyId(account.id);
    setNotice(null);
    try {
      await elearnApi.patch('staff', `/accounts/${account.id}`, { status });
      await reload();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not update status.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (account: any) => {
    if (!window.confirm(`Delete ${account.name} (${account.email})? This cannot be undone.`)) return;
    setBusyId(account.id);
    setNotice(null);
    try {
      await elearnApi.del('staff', `/accounts/${account.id}`);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(account.id);
        return next;
      });
      await reload();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not delete account.');
    } finally {
      setBusyId(null);
    }
  };

  const openAccess = (member: any) => {
    setAccessMember(member);
    setAccessChecked(member.permissions ?? []);
    setAccessError(null);
  };

  const toggleAccess = (key: string) => {
    setAccessChecked((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  };

  const saveAccess = async () => {
    if (!accessMember) return;
    setAccessSaving(true);
    setAccessError(null);
    try {
      const res = await elearnApi.put<any>('staff', `/members/${accessMember.id}/permissions`, {
        permissions: accessChecked,
      });
      setAccessMember(null);
      await reload();
      return res;
    } catch (err: any) {
      setAccessError(err?.message ?? 'Could not save member access.');
    } finally {
      setAccessSaving(false);
    }
  };

  const catalogGroups = useMemo(() => {
    const groups: Record<string, any[]> = {};
    for (const item of catalog) {
      if (!assignable.includes(item.key)) continue;
      groups[item.group] = groups[item.group] ?? [];
      groups[item.group].push(item);
    }
    return Object.entries(groups);
  }, [catalog, assignable]);

  const adminOnlyItems = useMemo(() => catalog.filter((item) => item.adminOnly), [catalog]);

  return (
    <div>
      <PageHeader
        title={config.title}
        description={config.description}
        action={
          <>
            <button type="button" onClick={() => list.refetch()} className={btnGhost} disabled={list.isFetching}>
              <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
            </button>
            <button type="button" onClick={openCreate} className={btnPrimary}>
              <Plus size={14} aria-hidden="true" /> Add {config.singular}
            </button>
          </>
        }
      />
      <ErrorBanner message={list.isError ? `Could not load ${config.title.toLowerCase()}.` : null} />
      {notice && (
        <p role="status" className="mb-3 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-semibold text-brand-800">
          {notice}
        </p>
      )}

      <div className="mb-4 flex flex-col gap-3 rounded border border-line bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <form
          className="flex flex-1 flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(searchInput.trim());
            list.resetPage();
          }}
        >
          <SearchField value={searchInput} onChange={setSearchInput} placeholder={`Search ${config.title.toLowerCase()}…`} className="sm:max-w-sm sm:flex-1" />
          <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">
            Search
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <FilterTabs
            options={STATUS_FILTERS}
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              setSelected(new Set());
              list.resetPage();
            }}
            label="Filter accounts by status"
          />
          {(searchInput || query || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setQuery('');
                setStatusFilter('ALL');
                list.resetPage();
              }}
              className="min-h-10 rounded border border-line px-3 text-xs font-bold text-muted hover:text-ink"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <ElearnBulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() => void runBulk('activate')}
          className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
        >
          {role === 'STUDENT' ? 'Approve / activate' : 'Reactivate'}
        </button>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() => void runBulk('suspend')}
          className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-amber-800 hover:border-amber-400 disabled:opacity-50"
        >
          Suspend
        </button>
        <button
          type="button"
          disabled={bulkBusy}
          onClick={() => void runBulk('delete')}
          className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50"
        >
          Delete
        </button>
      </ElearnBulkBar>

      {list.isPending ? (
        <TablePageSkeleton rows={6} filters={false} />
      ) : list.rows.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No {config.title.toLowerCase()} match your filters.
        </div>
      ) : (
        <div className="overflow-hidden rounded border border-line bg-white">
          {selectableRows.length > 1 && (
            <div className="flex items-center gap-2 border-b border-line bg-cream px-4 py-2.5 text-[11px] font-semibold text-muted">
              <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all accounts on this page" className="h-4 w-4 accent-brand-700" />
              Select all on this page
            </div>
          )}
          <div className={`space-y-2.5 p-3 transition-opacity ${list.isFetching ? 'opacity-60' : ''}`}>
            {list.rows.map((account: any) => (
              <article key={account.id} className="flex flex-wrap items-center gap-3 rounded border border-line bg-white px-3 py-3">
                <input
                  type="checkbox"
                  checked={selected.has(account.id)}
                  onChange={() => toggleSelected(account.id)}
                  disabled={account.id === currentUserId}
                  aria-label={`Select ${account.name}`}
                  title={account.id === currentUserId ? 'You cannot run bulk actions on your own account.' : `Select ${account.name}`}
                  className="h-4 w-4 shrink-0 accent-brand-700 disabled:opacity-30"
                />
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-900 text-[11px] font-extrabold text-lime-accent">
                  {String(account.name ?? '?').slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="truncate text-sm font-extrabold text-ink">{account.name}</h3>
                    {account.id === currentUserId && (
                      <span className="rounded bg-cream px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-muted">You</span>
                    )}
                    <StatusPill status={account.status} />
                    {account.linkedFromSchool && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-brand-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-brand-800">
                        <ShieldCheck size={10} aria-hidden="true" /> School-linked
                      </span>
                    )}
                    {account.role === 'MEMBER' && (
                      <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-sky-800">
                        {(account.permissions ?? []).length} section{(account.permissions ?? []).length === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] font-semibold text-muted">
                    {account.email}
                    {account.role !== role ? ` · ${account.role}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {role === 'STUDENT' && account.status === 'PENDING' && (
                    <button type="button" onClick={() => quickStatus(account, 'ACTIVE')} disabled={busyId === account.id} className="inline-flex min-h-8 items-center gap-1 rounded border border-brand-300 bg-brand-50 px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-500 disabled:opacity-50">
                      <CheckCircle2 size={11} aria-hidden="true" /> Approve
                    </button>
                  )}
                  {role === 'MEMBER' && (
                    <button type="button" onClick={() => openAccess(account)} className="inline-flex min-h-8 items-center gap-1 rounded border border-sky-200 bg-sky-50 px-2.5 text-[10px] font-extrabold text-sky-800 hover:border-sky-400">
                      <KeyRound size={11} aria-hidden="true" /> Access
                    </button>
                  )}
                  {account.status === 'ACTIVE' && account.id !== currentUserId && (
                    <button type="button" onClick={() => quickStatus(account, 'SUSPENDED')} disabled={busyId === account.id} className="inline-flex min-h-8 items-center rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-amber-800 hover:border-amber-400 disabled:opacity-50">
                      Suspend
                    </button>
                  )}
                  {account.status === 'SUSPENDED' && (
                    <button type="button" onClick={() => quickStatus(account, 'ACTIVE')} disabled={busyId === account.id} className="inline-flex min-h-8 items-center rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50">
                      Reactivate
                    </button>
                  )}
                  <button type="button" onClick={() => openEdit(account)} className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-400">
                    <Pencil size={11} aria-hidden="true" /> Edit
                  </button>
                  {account.id !== currentUserId && (
                    <button type="button" onClick={() => remove(account)} disabled={busyId === account.id} className="inline-flex min-h-8 items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50">
                      <Trash2 size={11} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          <ElearnPager
            total={list.total}
            page={list.page}
            pageCount={list.pageCount}
            limit={list.limit}
            onPage={list.setPage}
            onLimit={list.setLimit}
            disabled={list.isFetching}
            noun={`${config.singular}(s)`}
          />
        </div>
      )}

      {/* Create / edit account */}
      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${config.singular}` : `Add ${config.singular}`}
        description={
          role === 'MEMBER' && !editing
            ? 'Create the member first, then use “Access” to assign exactly what they can open. New members start with no access.'
            : undefined
        }
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="account-form" disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : `Create ${config.singular}`}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="account-form" onSubmit={save} className="space-y-4">
          <Field label="Full name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} required /></Field>
          <Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} required /></Field>
          <Field label={editing ? 'New password (optional)' : 'Password'} hint={editing ? 'Leave blank to keep the current password. Resetting signs the account out everywhere.' : 'At least 8 characters.'}>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} autoComplete="new-password" required={!editing} minLength={8} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="ACTIVE">Active</option>
                <option value="PENDING">Pending</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </Field>
            <Field label="Role" hint={editing && editing.id === currentUserId ? 'You cannot change your own role.' : 'Admin has full access; members only get what you assign.'}>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AccountRole })} className={inputCls} disabled={editing?.id === currentUserId}>
                <option value="ADMIN">Admin</option>
                <option value="MEMBER">Member</option>
                <option value="STUDENT">Student</option>
              </select>
            </Field>
          </div>
        </form>
      </SlideOver>

      {/* Member access assignment */}
      <SlideOver
        open={Boolean(accessMember)}
        onClose={() => setAccessMember(null)}
        title={`Assign access — ${accessMember?.name ?? 'Member'}`}
        description="Tick exactly the sections this member can open. Changes apply immediately on their next request; admin-only sections can never be granted."
        footer={
          <>
            <button type="button" onClick={() => setAccessMember(null)} className={btnGhost}>Cancel</button>
            <button type="button" onClick={saveAccess} disabled={accessSaving} className={btnPrimary}>
              {accessSaving ? 'Saving…' : `Save access (${accessChecked.length})`}
            </button>
          </>
        }
      >
        <ErrorBanner message={accessError} />
        <div className="mb-4 flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setAccessChecked(preset.keys.filter((key) => assignable.includes(key)))}
              className="min-h-8 rounded border border-brand-200 bg-brand-50 px-3 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
            >
              {preset.label}
            </button>
          ))}
          <button type="button" onClick={() => setAccessChecked([])} className="min-h-8 rounded border border-line bg-white px-3 text-[11px] font-extrabold text-muted hover:border-rose-300 hover:text-rose-700">
            Clear all
          </button>
        </div>

        <div className="space-y-4">
          {catalogGroups.map(([group, items]) => (
            <section key={group} className="rounded border border-line bg-cream p-3.5">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">{group}</p>
              <div className="mt-2 space-y-1.5">
                {items.map((item) => {
                  const checked = accessChecked.includes(item.key);
                  return (
                    <label key={item.key} className={`flex cursor-pointer items-start gap-2.5 rounded border px-3 py-2 transition ${checked ? 'border-brand-300 bg-brand-50' : 'border-line bg-white hover:border-brand-200'}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleAccess(item.key)} className="mt-0.5 h-4 w-4 accent-brand-700" />
                      <span className="min-w-0">
                        <span className="block text-xs font-extrabold text-ink">{item.label}</span>
                        <span className="mt-0.5 block text-[10px] leading-relaxed text-muted">{item.description}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {adminOnlyItems.length > 0 && (
          <section className="mt-4 rounded border border-line bg-cream/60 p-3.5">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted">
              <Lock size={11} aria-hidden="true" /> Admin-only — never assignable to members
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {adminOnlyItems.map((item) => (
                <span key={item.key} className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-bold text-muted">
                  {item.label}
                </span>
              ))}
            </div>
          </section>
        )}
      </SlideOver>
    </div>
  );
};
