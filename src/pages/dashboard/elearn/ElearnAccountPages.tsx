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
  LoadingBlock,
  PageHeader,
  SearchField,
  SlideOver,
  StatusPill,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';

type AccountRole = 'ADMIN' | 'MEMBER' | 'STUDENT';

const ROLE_CONFIG: Record<
  AccountRole,
  { title: string; singular: string; description: string; endpoint: string }
> = {
  ADMIN: {
    title: 'Elearn Admins',
    singular: 'admin',
    description:
      'Administrators have full access to every Elearn console section. School admins are auto-linked when they open the Elearn workspace from the school dashboard; you can also add Elearn-native admins here.',
    endpoint: '/accounts/admins',
  },
  MEMBER: {
    title: 'Members',
    singular: 'member',
    description:
      'Members (teachers and contributors) are created here and never from public signup. Use “Access” to choose exactly which console sections each member can open — until you assign access, they see nothing.',
    endpoint: '/accounts/members',
  },
  STUDENT: {
    title: 'Students',
    singular: 'student',
    description:
      'Students sign up on the public Elearning site and study there — they have no console access. Approve pending signups, suspend accounts or reset passwords here.',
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
    keys: ['dashboard.view', 'content.subjects', 'content.lessons', 'content.videos', 'content.news', 'assessments.questions'],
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
  const { data, loading, error, reload, setError } = useElearnStaffList<any>(config.endpoint);
  const { data: classes } = useElearnStaffList<any>('/classes');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    status: 'ACTIVE',
    role: role as AccountRole,
    classSlug: '',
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((account) => {
      if (statusFilter !== 'ALL' && account.status !== statusFilter) return false;
      if (!q) return true;
      return `${account.name} ${account.email} ${account.className ?? ''}`.toLowerCase().includes(q);
    });
  }, [data, query, statusFilter]);

  const currentUserId = (currentStaff as any)?.id;

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', email: '', password: '', status: 'ACTIVE', role, classSlug: '' });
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
      classSlug: account.classSlug ?? '',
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
          classSlug: form.classSlug || null,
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
          classSlug: form.classSlug || undefined,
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
    setError(null);
    try {
      await elearnApi.patch('staff', `/accounts/${account.id}`, { status });
      await reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not update status.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (account: any) => {
    if (!window.confirm(`Delete ${account.name} (${account.email})? This cannot be undone.`)) return;
    setBusyId(account.id);
    try {
      await elearnApi.del('staff', `/accounts/${account.id}`);
      await reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete account.');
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
          <button type="button" onClick={openCreate} className={btnPrimary}>
            <Plus size={14} aria-hidden="true" /> Add {config.singular}
          </button>
        }
      />
      <ErrorBanner message={error} />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <SearchField value={query} onChange={setQuery} placeholder={`Search ${config.title.toLowerCase()}…`} className="md:max-w-sm md:flex-1" />
        <div className="flex items-center gap-2">
          <FilterTabs options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} label="Filter accounts by status" />
          <button type="button" onClick={reload} className={btnGhost} disabled={loading} aria-label="Refresh accounts">
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No {config.title.toLowerCase()} match your filters.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((account) => (
            <article key={account.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-[11px] font-extrabold text-lime-300">
                {String(account.name ?? '?').slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="truncate text-sm font-extrabold text-ink">{account.name}</h3>
                  {account.id === currentUserId && (
                    <span className="rounded-full bg-cream px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-muted">You</span>
                  )}
                  <StatusPill status={account.status} />
                  {account.linkedFromSchool && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-800">
                      <ShieldCheck size={10} aria-hidden="true" /> School-linked
                    </span>
                  )}
                  {account.role === 'MEMBER' && (
                    <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-sky-800">
                      {(account.permissions ?? []).length} section{(account.permissions ?? []).length === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[11px] font-semibold text-muted">
                  {account.email}
                  {account.className ? ` · ${account.className}` : ''}
                  {account.role !== role ? ` · ${account.role}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {role === 'STUDENT' && account.status === 'PENDING' && (
                  <button type="button" onClick={() => quickStatus(account, 'ACTIVE')} disabled={busyId === account.id} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 text-[10px] font-extrabold text-emerald-800 hover:border-emerald-500 disabled:opacity-50">
                    <CheckCircle2 size={11} aria-hidden="true" /> Approve
                  </button>
                )}
                {role === 'MEMBER' && (
                  <button type="button" onClick={() => openAccess(account)} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 text-[10px] font-extrabold text-sky-800 hover:border-sky-400">
                    <KeyRound size={11} aria-hidden="true" /> Access
                  </button>
                )}
                {(role === 'MEMBER' || role === 'ADMIN') && account.status === 'ACTIVE' && account.id !== currentUserId && (
                  <button type="button" onClick={() => quickStatus(account, 'SUSPENDED')} disabled={busyId === account.id} className="inline-flex min-h-8 items-center rounded-full border border-line bg-white px-2.5 text-[10px] font-extrabold text-amber-800 hover:border-amber-400 disabled:opacity-50">
                    Suspend
                  </button>
                )}
                {(role === 'MEMBER' || role === 'ADMIN') && account.status === 'SUSPENDED' && (
                  <button type="button" onClick={() => quickStatus(account, 'ACTIVE')} disabled={busyId === account.id} className="inline-flex min-h-8 items-center rounded-full border border-line bg-white px-2.5 text-[10px] font-extrabold text-emerald-800 hover:border-emerald-400 disabled:opacity-50">
                    Reactivate
                  </button>
                )}
                <button type="button" onClick={() => openEdit(account)} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line bg-white px-2.5 text-[10px] font-extrabold text-emerald-800 hover:border-emerald-400">
                  <Pencil size={11} aria-hidden="true" /> Edit
                </button>
                {account.id !== currentUserId && (
                  <button type="button" onClick={() => remove(account)} disabled={busyId === account.id} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50">
                    <Trash2 size={11} aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / edit account */}
      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${config.singular}` : `Add ${config.singular}`}
        description={
          role === 'MEMBER' && !editing
            ? 'Create the member first, then use “Access” to assign exactly what they can open. New members start with no console access.'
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
          {(form.role === 'STUDENT' || role === 'STUDENT') && (
            <Field label="Class">
              <select value={form.classSlug} onChange={(e) => setForm({ ...form, classSlug: e.target.value })} className={inputCls}>
                <option value="">No class</option>
                {classes.map((cls) => <option key={cls.id} value={cls.slug}>{cls.name}</option>)}
              </select>
            </Field>
          )}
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
              className="min-h-8 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-extrabold text-emerald-800 hover:border-emerald-400"
            >
              {preset.label}
            </button>
          ))}
          <button type="button" onClick={() => setAccessChecked([])} className="min-h-8 rounded-full border border-line bg-white px-3 text-[11px] font-extrabold text-muted hover:border-rose-300 hover:text-rose-700">
            Clear all
          </button>
        </div>

        <div className="space-y-4">
          {catalogGroups.map(([group, items]) => (
            <section key={group} className="rounded-2xl border border-line bg-[#fbfdfc] p-3.5">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">{group}</p>
              <div className="mt-2 space-y-1.5">
                {items.map((item) => {
                  const checked = accessChecked.includes(item.key);
                  return (
                    <label key={item.key} className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 transition ${checked ? 'border-emerald-300 bg-emerald-50' : 'border-line bg-white hover:border-emerald-200'}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleAccess(item.key)} className="mt-0.5 h-4 w-4 accent-emerald-700" />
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
          <section className="mt-4 rounded-2xl border border-line bg-cream/60 p-3.5">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted">
              <Lock size={11} aria-hidden="true" /> Admin-only — never assignable to members
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {adminOnlyItems.map((item) => (
                <span key={item.key} className="rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-bold text-muted">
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

// ─── Classes ───────────────────────────────────────────────────────────────────

export const ElearnClassesPage = () => {
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/classes');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', level: 'Senior', order: 0 });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', slug: '', level: 'Senior', order: data.length + 1 });
    setFormError(null);
    setOpen(true);
  };
  const openEdit = (cls: any) => {
    setEditing(cls);
    setForm({ name: cls.name ?? '', slug: cls.slug ?? '', level: cls.level ?? 'Senior', order: Number(cls.order) || 0 });
    setFormError(null);
    setOpen(true);
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.name.trim()) return setFormError('Class name is required.');
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (editing) await elearnApi.patch('staff', `/classes/${editing.id}`, payload);
      else await elearnApi.post('staff', '/classes', payload);
      setOpen(false);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save class.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async (cls: any) => {
    if (!window.confirm(`Delete class “${cls.name}”?`)) return;
    setBusyId(cls.id);
    try {
      await elearnApi.del('staff', `/classes/${cls.id}`);
      await reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete class.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Classes"
        description="Class levels (JSS 1 – SSS 3) used to group subjects, lessons, videos, questions and students."
        action={<button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> Add class</button>}
      />
      <ErrorBanner message={error} />
      {loading ? (
        <LoadingBlock />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((cls) => (
            <article key={cls.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-ink">{cls.name}</h3>
                  <p className="text-[10px] font-semibold text-muted">/{cls.slug}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${cls.level === 'Junior' ? 'bg-sky-50 text-sky-800' : 'bg-violet-50 text-violet-800'}`}>{cls.level}</span>
              </div>
              <p className="mt-2 text-[10px] font-semibold text-muted">Order {cls.order}</p>
              <div className="mt-3 flex gap-1.5 border-t border-line pt-3">
                <button type="button" onClick={() => openEdit(cls)} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line bg-white px-2.5 text-[10px] font-extrabold text-emerald-800 hover:border-emerald-400"><Pencil size={11} aria-hidden="true" /> Edit</button>
                <button type="button" onClick={() => remove(cls)} disabled={busyId === cls.id} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50"><Trash2 size={11} aria-hidden="true" /> Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit class' : 'Add class'}
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="class-form" disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create class'}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="class-form" onSubmit={save} className="space-y-4">
          <Field label="Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="JSS 1" required /></Field>
          <Field label="Slug (optional)"><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="jss1" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Level">
              <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className={inputCls}>
                <option value="Junior">Junior</option>
                <option value="Senior">Senior</option>
              </select>
            </Field>
            <Field label="Order"><input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={inputCls} /></Field>
          </div>
        </form>
      </SlideOver>
    </div>
  );
};
