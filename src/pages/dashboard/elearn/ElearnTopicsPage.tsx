import { useMemo, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import {
  btnDanger,
  btnGhost,
  btnPrimary,
  ErrorBanner,
  Field,
  inputCls,
  PageHeader,
  SearchField,
  SlideOver,
  StatusPill,
  textareaCls,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';
import { ElearnBulkBar, ElearnPager, useElearnPagedList } from '@/components/elearn-admin/ElearnListUI';
import { TablePageSkeleton } from '@/components/ui/PageSkeletons';

const emptyTopic = { subjectSlug: '', name: '', slug: '', description: '', order: 0, status: 'PUBLISHED' };

export const ElearnTopicsPage = () => {
  const { data: subjects = [] } = useElearnStaffList<any>('/subjects');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptyTopic });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filters = useMemo(
    () => ({
      q: query || undefined,
      subject: subjectFilter || undefined,
      status: statusFilter || undefined,
    }),
    [query, subjectFilter, statusFilter],
  );
  const list = useElearnPagedList<any>(
    ['elearn-topics', query, subjectFilter, statusFilter],
    '/topics',
    filters,
    { initialLimit: 10 },
  );

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allSelected = list.rows.length > 0 && list.rows.every((row: any) => selected.has(row.id));
  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(list.rows.map((row: any) => row.id)));
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyTopic, subjectSlug: subjectFilter || subjects[0]?.slug || '' });
    setFormError(null);
    setOpen(true);
  };
  const openEdit = (topic: any) => {
    setEditing(topic);
    setForm({
      subjectSlug: topic.subjectSlug ?? '',
      name: topic.name ?? '',
      slug: topic.slug ?? '',
      description: topic.description ?? '',
      order: Number(topic.order) || 0,
      status: topic.status ?? 'PUBLISHED',
    });
    setFormError(null);
    setOpen(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.name.trim()) return setFormError('Topic name is required.');
    if (!form.subjectSlug) return setFormError('Choose a subject.');
    setSaving(true);
    try {
      const payload = { ...form, subjectSlug: form.subjectSlug, order: Number(form.order) || 0 };
      if (editing) await elearnApi.patch('staff', `/topics/${editing.id}`, payload);
      else await elearnApi.post('staff', '/topics', payload);
      setOpen(false);
      await list.invalidate();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save topic.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (topic: any) => {
    if (!window.confirm(`Delete topic “${topic.name}”? It must have no questions.`)) return;
    setBusyId(topic.id);
    setNotice(null);
    try {
      await elearnApi.del('staff', `/topics/${topic.id}`);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(topic.id);
        return next;
      });
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not delete topic.');
    } finally {
      setBusyId(null);
    }
  };

  const bulk = async (action: string, extra: Record<string, unknown> = {}) => {
    if (selected.size === 0) return;
    if (action === 'delete' && !window.confirm(`Delete ${selected.size} selected topic(s)? Topics with questions will be skipped.`)) return;
    try {
      const res = await elearnApi.post<any>('staff', '/topics/bulk', { ids: [...selected], action, ...extra });
      const failed = res.data?.failed ?? [];
      setNotice(
        failed.length
          ? `${res.data?.succeeded?.length ?? 0} updated · ${failed.length} failed: ${failed[0]?.message ?? ''}`
          : `${res.data?.succeeded?.length ?? selected.size} topic(s) updated.`,
      );
      setSelected(new Set());
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Bulk action failed.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Topics"
        description="Topics are subject-scoped and are used to group questions in the Question Bank, AI Scanner and public Past Questions filters."
        action={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => list.refetch()} className={btnGhost} disabled={list.isFetching}>
              <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
            </button>
            <button type="button" onClick={openCreate} className={btnPrimary}>
              <Plus size={14} aria-hidden="true" /> Add topic
            </button>
          </div>
        }
      />
      <ErrorBanner message={list.isError ? 'Could not load topics.' : null} />
      {notice && (
        <p role="status" className="mb-3 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-semibold text-brand-800">
          {notice}
        </p>
      )}

      <div className="mb-4 flex flex-col gap-2 rounded border border-line bg-white p-4 lg:flex-row lg:items-center">
        <form
          className="flex flex-1 flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(searchInput.trim());
            list.resetPage();
          }}
        >
          <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search topics…" className="sm:max-w-xs sm:flex-1" />
          <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">
            Search
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          <select
            value={subjectFilter}
            onChange={(event) => {
              setSubjectFilter(event.target.value);
              list.resetPage();
            }}
            aria-label="Filter by subject"
            className="min-h-10 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
          >
            <option value="">All subjects</option>
            {subjects.map((subject: any) => (
              <option key={subject.id} value={subject.slug}>
                {subject.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              list.resetPage();
            }}
            aria-label="Filter by status"
            className="min-h-10 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
          >
            <option value="">All statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
          {(searchInput || query || subjectFilter || statusFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setQuery('');
                setSubjectFilter('');
                setStatusFilter('');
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
        <button type="button" onClick={() => bulk('status', { status: 'PUBLISHED' })} className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400">
          Publish
        </button>
        <button type="button" onClick={() => bulk('status', { status: 'DRAFT' })} className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400">
          Draft
        </button>
        <button type="button" onClick={() => bulk('status', { status: 'ARCHIVED' })} className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400">
          Archive
        </button>
        <button type="button" onClick={() => bulk('delete')} className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-extrabold text-rose-700 hover:border-rose-400">
          Delete
        </button>
      </ElearnBulkBar>

      {list.isPending ? (
        <TablePageSkeleton rows={6} filters={false} />
      ) : list.rows.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No topics match your filters. Add topics so every question can be grouped cleanly.
        </div>
      ) : (
        <div className="overflow-hidden rounded border border-line bg-white">
          <div className="hidden grid-cols-[36px_1.3fr_1fr_1fr_auto_auto_auto] items-center gap-3 border-b border-line bg-cream px-4 py-2.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-muted lg:grid">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all topics on this page" className="h-4 w-4 accent-brand-700" />
            <span>Topic</span><span>Subject</span><span>Slug</span><span>Questions</span><span>Status</span><span>Actions</span>
          </div>
          <ul className={`divide-y divide-line transition-opacity ${list.isFetching ? 'opacity-60' : ''}`}>
            {list.rows.map((topic: any) => (
              <li key={topic.id} className="grid gap-2 px-4 py-3 lg:grid-cols-[36px_1.3fr_1fr_1fr_auto_auto_auto] lg:items-center lg:gap-3">
                <input
                  type="checkbox"
                  checked={selected.has(topic.id)}
                  onChange={() => toggle(topic.id)}
                  aria-label={`Select ${topic.name}`}
                  className="h-4 w-4 accent-brand-700"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-ink">{topic.name}</p>
                  {topic.description && <p className="line-clamp-1 text-[10px] text-muted">{topic.description}</p>}
                </div>
                <span className="text-[11px] font-semibold text-brand-800">{topic.subjectName || topic.subjectSlug || '—'}</span>
                <span className="truncate text-[10px] font-semibold text-muted">/{topic.slug}</span>
                <span className="text-[11px] font-bold text-ink">{topic.questionCount ?? 0}</span>
                <StatusPill status={topic.status} />
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => openEdit(topic)} className={btnGhost}><Pencil size={12} aria-hidden="true" /> Edit</button>
                  <button type="button" onClick={() => remove(topic)} disabled={busyId === topic.id} className={btnDanger}><Trash2 size={12} aria-hidden="true" /> Delete</button>
                </div>
              </li>
            ))}
          </ul>
          <ElearnPager
            total={list.total}
            page={list.page}
            pageCount={list.pageCount}
            limit={list.limit}
            onPage={list.setPage}
            onLimit={list.setLimit}
            disabled={list.isFetching}
            noun="topic(s)"
          />
        </div>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit topic' : 'Add topic'}
        description="Topics belong to one subject and are shared across exam types and years."
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="topic-form" disabled={saving} className={btnPrimary}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create topic'}
            </button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="topic-form" onSubmit={save} className="space-y-4">
          <Field label="Subject">
            <select value={form.subjectSlug} onChange={(e) => setForm({ ...form, subjectSlug: e.target.value })} className={inputCls} required>
              <option value="" disabled>Choose subject</option>
              {subjects.map((subject: any) => (
                <option key={subject.id} value={subject.slug}>{subject.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="e.g. Quadratic Equations" required />
            </Field>
            <Field label="Slug (optional)">
              <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="auto from name" />
            </Field>
          </div>
          <Field label="Description">
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className={textareaCls} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Order">
              <input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={inputCls} />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </Field>
          </div>
        </form>
      </SlideOver>
    </div>
  );
};
