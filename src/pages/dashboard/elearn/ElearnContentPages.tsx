import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Eye, ImagePlus, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ElearnIcon, contentIconKey, subjectIconKey } from '@/elearning/icons';
import { compressImageFile } from '@/elearning/imageUtils';
import { parseVideoUrl } from '@/elearning/videoEmbed';
import { ElearnVideoPlayer } from '@/elearning/components/ElearnVideoPlayer';
import { ArticleBody } from '@/components/news/ArticleBody';
import { Card, CardHead, Pill } from '@/components/dashboard/DashboardUI';
import {
  btnGhost,
  btnPrimary,
  ErrorBanner,
  Field,
  IconSelect,
  inputCls,
  LoadingBlock,
  PageHeader,
  SearchField,
  SlideOver,
  splitLines,
  StatusPill,
  textareaCls,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';
import { ElearnBulkBar, ElearnPager, useElearnPagedList } from '@/components/elearn-admin/ElearnListUI';
import { ElearnListSkeleton, FormPageSkeleton } from '@/components/ui/PageSkeletons';

const DEFAULT_GRADIENT = 'from-brand-500 to-teal-700';
const FILTER_SELECT =
  'min-h-10 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500';

function useBulkAction(
  path: string,
  invalidate: () => unknown,
  selected: Set<string>,
  clearSelection: () => void,
  setNotice: (value: string | null) => void,
) {
  const [busy, setBusy] = useState(false);
  const run = async (action: string, extra: Record<string, unknown> = {}, confirmMessage?: string) => {
    if (selected.size === 0) return;
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await elearnApi.post<any>('staff', path, { ids: [...selected], action, ...extra });
      const succeeded = res.data?.succeeded?.length ?? 0;
      const failed: Array<{ id: string; message: string }> = res.data?.failed ?? [];
      if (failed.length) {
        setNotice(`${succeeded} updated · ${failed.length} skipped (${failed[0]?.message ?? 'not allowed'}).`);
      } else {
        setNotice(`${succeeded} item${succeeded === 1 ? '' : 's'} updated.`);
      }
      clearSelection();
      await Promise.resolve(invalidate());
    } catch (err: any) {
      setNotice(err?.message ?? 'Bulk action failed.');
    } finally {
      setBusy(false);
    }
  };
  return { run, busy };
}

const ContentBulkBar = ({
  selected,
  clearSelection,
  run,
  busy,
}: {
  selected: Set<string>;
  clearSelection: () => void;
  run: (action: string, extra?: Record<string, unknown>, confirmMessage?: string) => Promise<void>;
  busy: boolean;
}) => (
  <ElearnBulkBar count={selected.size} onClear={clearSelection}>
    <button
      type="button"
      disabled={busy}
      onClick={() => void run('status', { status: 'PUBLISHED' })}
      className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
    >
      Publish
    </button>
    <button
      type="button"
      disabled={busy}
      onClick={() => void run('status', { status: 'DRAFT' })}
      className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
    >
      Move to draft
    </button>
    <button
      type="button"
      disabled={busy}
      onClick={() => void run('status', { status: 'ARCHIVED' })}
      className="rounded border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
    >
      Archive
    </button>
    <button
      type="button"
      disabled={busy}
      onClick={() =>
        void run(
          'delete',
          {},
          `Delete ${selected.size} selected item${selected.size === 1 ? '' : 's'}? This cannot be undone. Items still in use will be skipped.`,
        )
      }
      className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50"
    >
      Delete
    </button>
  </ElearnBulkBar>
);

const RowActions = ({
  onEdit,
  onDelete,
  busy,
}: {
  onEdit: () => void;
  onDelete: () => void;
  busy?: boolean;
}) => (
  <div className="flex items-center gap-1.5">
    <button type="button" onClick={onEdit} className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-400">
      <Pencil size={11} aria-hidden="true" /> Edit
    </button>
    <button type="button" onClick={onDelete} disabled={busy} className="inline-flex min-h-8 items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50">
      <Trash2 size={11} aria-hidden="true" /> Delete
    </button>
  </div>
);

const StatusFilter = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <select value={value} onChange={(event) => onChange(event.target.value)} className={FILTER_SELECT} aria-label="Filter by status">
    <option value="ALL">All statuses</option>
    <option value="PUBLISHED">Published</option>
    <option value="DRAFT">Draft</option>
    <option value="ARCHIVED">Archived</option>
  </select>
);

// ─── Subjects ──────────────────────────────────────────────────────────────────

const emptySubject = {
  name: '',
  slug: '',
  icon: 'book-open',
  gradient: DEFAULT_GRADIENT,
  description: '',
  order: 0,
  status: 'PUBLISHED',
};

export const ElearnSubjectsPage = () => {
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptySubject });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const list = useElearnPagedList<any>(
    ['elearn-subjects', query, statusFilter],
    '/subjects',
    { q: query || undefined, status: statusFilter === 'ALL' ? undefined : statusFilter },
    { initialLimit: 10 },
  );
  const bulk = useBulkAction('/subjects/bulk', list.invalidate, selected, () => setSelected(new Set()), setNotice);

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
    setForm({ ...emptySubject });
    setFormError(null);
    setOpen(true);
  };
  const openEdit = (subject: any) => {
    setEditing(subject);
    setForm({
      name: subject.name ?? '',
      slug: subject.slug ?? '',
      icon: subjectIconKey(subject.slug, subject.icon),
      gradient: subject.gradient ?? DEFAULT_GRADIENT,
      description: subject.description ?? '',
      order: Number(subject.order) || 0,
      status: subject.status ?? 'PUBLISHED',
    });
    setFormError(null);
    setOpen(true);
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.name.trim()) {
      setFormError('Subject name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (editing) await elearnApi.patch('staff', `/subjects/${editing.id}`, payload);
      else await elearnApi.post('staff', '/subjects', payload);
      setOpen(false);
      await list.invalidate();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save subject.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async (subject: any) => {
    if (!window.confirm(`Delete “${subject.name}”? Subjects with lessons, questions or videos in use will be blocked.`)) return;
    setBusyId(subject.id);
    setNotice(null);
    try {
      await elearnApi.del('staff', `/subjects/${subject.id}`);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(subject.id);
        return next;
      });
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not delete subject.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Subjects"
        description="Subjects group lessons, videos, topics, past questions and Q&A. Every subject appears automatically in the Question Bank and Study library."
        action={
          <>
            <button type="button" onClick={() => list.refetch()} className={btnGhost} disabled={list.isFetching}>
              <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
            </button>
            <button type="button" onClick={openCreate} className={btnPrimary}>
              <Plus size={14} aria-hidden="true" /> Add subject
            </button>
          </>
        }
      />
      <ErrorBanner message={list.isError ? 'Could not load subjects.' : null} />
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
          <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search subjects…" className="sm:max-w-xs sm:flex-1" />
          <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">
            Search
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <StatusFilter
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              list.resetPage();
            }}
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

      <ContentBulkBar selected={selected} clearSelection={() => setSelected(new Set())} run={bulk.run} busy={bulk.busy} />

      {list.isPending ? (
        <ElearnListSkeleton rows={6} filters={false} />
      ) : list.rows.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No subjects match your filters.
        </div>
      ) : (
        <>
          <div className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold text-muted">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all subjects on this page" className="h-4 w-4 accent-brand-700" />
            Select all on this page
          </div>
          <div className={`grid gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${list.isFetching ? 'opacity-60' : ''}`}>
            {list.rows.map((subject: any) => (
              <article key={subject.id} className="flex flex-col rounded border border-line bg-white p-4">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selected.has(subject.id)}
                    onChange={() => toggle(subject.id)}
                    aria-label={`Select ${subject.name}`}
                    className="mt-3.5 h-4 w-4 shrink-0 accent-brand-700"
                  />
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                    <ElearnIcon name={subjectIconKey(subject.slug, subject.icon)} size={22} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-extrabold text-ink">{subject.name}</h3>
                      <StatusPill status={subject.status} />
                    </div>
                    <p className="truncate text-[10px] font-semibold text-muted">/{subject.slug}</p>
                  </div>
                </div>
                <p className="mt-2.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{subject.description || 'No description.'}</p>
                <div className="mt-3 border-t border-line pt-3">
                  <RowActions onEdit={() => openEdit(subject)} onDelete={() => remove(subject)} busy={busyId === subject.id} />
                </div>
              </article>
            ))}
          </div>
          <ElearnPager
            className="mt-3 rounded border border-line bg-white"
            total={list.total}
            page={list.page}
            pageCount={list.pageCount}
            limit={list.limit}
            onPage={list.setPage}
            onLimit={list.setLimit}
            disabled={list.isFetching}
            noun="subject(s)"
          />
        </>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit subject' : 'Add subject'}
        description="The icon and gradient are used on cards across the public Elearning site."
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="subject-form" disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create subject'}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="subject-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Mathematics" required /></Field>
            <Field label="Slug (optional)"><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="mathematics" /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Icon"><IconSelect value={form.icon} onChange={(icon) => setForm({ ...form, icon })} /></Field>
            <Field label="Order"><input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option><option value="ARCHIVED">Archived</option>
              </select>
            </Field>
          </div>
          <Field label="Gradient"><input value={form.gradient} onChange={(e) => setForm({ ...form, gradient: e.target.value })} className={inputCls} placeholder="from-brand-500 to-teal-700" /></Field>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className={textareaCls} /></Field>
        </form>
      </SlideOver>
    </div>
  );
};

// ─── Lessons ───────────────────────────────────────────────────────────────────

const emptyLesson = {
  title: '',
  slug: '',
  subjectSlug: '',
  summary: '',
  unit: '',
  durationMins: 15,
  objectives: '',
  content: '',
  keyPoints: '',
  resources: '',
  status: 'DRAFT',
};

const parseResources = (value: string) =>
  splitLines(value)
    .map((line) => {
      const [label = '', rest = ''] = line.split('|').map((part) => part.trim());
      return { label, type: (rest || 'note').toLowerCase() };
    })
    .filter((item) => item.label);

export const ElearnLessonsPage = () => {
  const { data: subjects = [] } = useElearnStaffList<any>('/subjects');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptyLesson });
  const [saving, setSaving] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const list = useElearnPagedList<any>(
    ['elearn-lessons', query, statusFilter, subjectFilter],
    '/lessons',
    {
      q: query || undefined,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      subjectSlug: subjectFilter || undefined,
    },
    { initialLimit: 10 },
  );
  const bulk = useBulkAction('/lessons/bulk', list.invalidate, selected, () => setSelected(new Set()), setNotice);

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
    setForm({ ...emptyLesson, subjectSlug: subjectFilter || subjects[0]?.slug || '', content: '' });
    setFormError(null);
    setOpen(true);
  };
  const openEdit = async (lesson: any) => {
    setEditing(lesson);
    setFormError(null);
    setOpen(true);
    setLoadingDetail(true);
    try {
      const res = await elearnApi.get<any>('staff', `/lessons/${lesson.id}`);
      const detail = res.data;
      setForm({
        title: detail.title ?? '',
        slug: detail.slug ?? '',
        subjectSlug: detail.subjectSlug ?? '',
        summary: detail.summary ?? '',
        unit: detail.unit ?? '',
        durationMins: Number(detail.durationMins) || 15,
        objectives: (detail.objectives ?? []).join('\n'),
        content: (detail.content ?? []).join('\n\n'),
        keyPoints: (detail.keyPoints ?? []).join('\n'),
        resources: (detail.resources ?? []).map((r: any) => `${r.label} | ${r.type}`).join('\n'),
        status: detail.status ?? 'DRAFT',
      });
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not load lesson.');
    } finally {
      setLoadingDetail(false);
    }
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.title.trim() || !form.subjectSlug) {
      setFormError('Title and subject are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        durationMins: Number(form.durationMins) || 15,
        objectives: splitLines(form.objectives),
        content: form.content,
        keyPoints: splitLines(form.keyPoints),
        resources: parseResources(form.resources),
      };
      if (editing) await elearnApi.patch('staff', `/lessons/${editing.id}`, payload);
      else await elearnApi.post('staff', '/lessons', payload);
      setOpen(false);
      await list.invalidate();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save lesson.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async (lesson: any) => {
    if (!window.confirm(`Delete “${lesson.title}”? This cannot be undone.`)) return;
    setBusyId(lesson.id);
    setNotice(null);
    try {
      await elearnApi.del('staff', `/lessons/${lesson.id}`);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(lesson.id);
        return next;
      });
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not delete lesson.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Lessons"
        description="Study notes shown on the public Elearning site. Write paragraphs separated by a blank line; objectives and key points go one per line."
        action={
          <>
            <button type="button" onClick={() => list.refetch()} className={btnGhost} disabled={list.isFetching}>
              <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
            </button>
            <button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> Add lesson</button>
          </>
        }
      />
      <ErrorBanner message={list.isError ? 'Could not load lessons.' : null} />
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
          <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search lessons…" className="sm:max-w-xs sm:flex-1" />
          <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">
            Search
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(event) => {
              setSubjectFilter(event.target.value);
              list.resetPage();
            }}
            aria-label="Filter lessons by subject"
            className={FILTER_SELECT}
          >
            <option value="">All subjects</option>
            {subjects.map((subject: any) => (
              <option key={subject.id} value={subject.slug}>{subject.name}</option>
            ))}
          </select>
          <StatusFilter
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              list.resetPage();
            }}
          />
          {(searchInput || query || statusFilter !== 'ALL' || subjectFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setQuery('');
                setStatusFilter('ALL');
                setSubjectFilter('');
                list.resetPage();
              }}
              className="min-h-10 rounded border border-line px-3 text-xs font-bold text-muted hover:text-ink"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <ContentBulkBar selected={selected} clearSelection={() => setSelected(new Set())} run={bulk.run} busy={bulk.busy} />

      {list.isPending ? (
        <ElearnListSkeleton rows={6} filters={false} />
      ) : list.rows.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">No lessons match your filters.</div>
      ) : (
        <>
          <div className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold text-muted">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all lessons on this page" className="h-4 w-4 accent-brand-700" />
            Select all on this page
          </div>
          <div className={`grid gap-3 transition-opacity sm:grid-cols-2 ${list.isFetching ? 'opacity-60' : ''}`}>
            {list.rows.map((lesson: any) => (
              <article key={lesson.id} className="flex flex-col rounded border border-line bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={selected.has(lesson.id)}
                      onChange={() => toggle(lesson.id)}
                      aria-label={`Select ${lesson.title}`}
                      className="mt-1 h-4 w-4 shrink-0 accent-brand-700"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
                        <ElearnIcon name={subjectIconKey(lesson.subjectSlug, lesson.subjectIcon)} size={13} />
                        {lesson.subjectName}
                      </p>
                      <h3 className="mt-1 text-sm font-extrabold leading-snug text-ink">{lesson.title}</h3>
                    </div>
                  </div>
                  <StatusPill status={lesson.status} />
                </div>
                <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{lesson.summary || 'No summary.'}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-muted">
                  <span className="rounded bg-cream px-2 py-0.5">{lesson.durationMins} min</span>
                  {lesson.unit && <span className="rounded bg-cream px-2 py-0.5">{lesson.unit}</span>}
                  <span className="ml-auto">/{lesson.slug}</span>
                </div>
                <div className="mt-3 border-t border-line pt-3">
                  <RowActions onEdit={() => openEdit(lesson)} onDelete={() => remove(lesson)} busy={busyId === lesson.id} />
                </div>
              </article>
            ))}
          </div>
          <ElearnPager
            className="mt-3 rounded border border-line bg-white"
            total={list.total}
            page={list.page}
            pageCount={list.pageCount}
            limit={list.limit}
            onPage={list.setPage}
            onLimit={list.setLimit}
            disabled={list.isFetching}
            noun="lesson(s)"
          />
        </>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit lesson' : 'Add lesson'}
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="lesson-form" disabled={saving || loadingDetail} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create lesson'}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        {loadingDetail ? (
          <FormPageSkeleton />
        ) : (
          <form id="lesson-form" onSubmit={save} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
              <Field label="Title"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} required /></Field>
              <Field label="Slug (optional)"><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="auto from title" /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Subject">
                <select value={form.subjectSlug} onChange={(e) => setForm({ ...form, subjectSlug: e.target.value })} className={inputCls} required>
                  <option value="" disabled>Choose subject</option>
                  {subjects.map((subject: any) => <option key={subject.id} value={subject.slug}>{subject.name}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Unit"><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={inputCls} placeholder="Unit 1 · Algebra" /></Field>
                <Field label="Duration (min)"><input type="number" min={1} value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })} className={inputCls} /></Field>
              </div>
            </div>
            <Field label="Summary"><textarea value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} rows={2} className={textareaCls} /></Field>
            <Field label="Learning objectives" hint="One objective per line."><textarea value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} rows={3} className={textareaCls} /></Field>
            <Field label="Lesson notes" hint="Separate paragraphs with a blank line."><textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={9} className={textareaCls} /></Field>
            <Field label="Key points" hint="One point per line."><textarea value={form.keyPoints} onChange={(e) => setForm({ ...form, keyPoints: e.target.value })} rows={3} className={textareaCls} /></Field>
            <Field label="Resources" hint="One per line: Label | type (note, pdf, worksheet, video)."><textarea value={form.resources} onChange={(e) => setForm({ ...form, resources: e.target.value })} rows={2} className={textareaCls} placeholder="Lesson notes (PDF) | pdf" /></Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
              </select>
            </Field>
          </form>
        )}
      </SlideOver>
    </div>
  );
};

// ─── Video lessons ─────────────────────────────────────────────────────────────

const emptyVideo = {
  title: '',
  slug: '',
  subjectSlug: '',
  description: '',
  durationMins: 10,
  videoUrl: '',
  icon: 'video',
  gradient: DEFAULT_GRADIENT,
  order: 0,
  status: 'DRAFT',
  chapters: '',
};

export const ElearnVideosPage = () => {
  const { data: subjects = [] } = useElearnStaffList<any>('/subjects');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptyVideo });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const list = useElearnPagedList<any>(
    ['elearn-videos', query, statusFilter, subjectFilter],
    '/videos',
    {
      q: query || undefined,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      subjectSlug: subjectFilter || undefined,
    },
    { initialLimit: 9 },
  );
  const bulk = useBulkAction('/videos/bulk', list.invalidate, selected, () => setSelected(new Set()), setNotice);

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
    setForm({ ...emptyVideo, subjectSlug: subjectFilter || subjects[0]?.slug || '' });
    setFormError(null);
    setOpen(true);
  };
  const openEdit = async (video: any) => {
    setEditing(video);
    setFormError(null);
    setOpen(true);
    try {
      const res = await elearnApi.get<any>('staff', `/videos/${video.id}`);
      const detail = res.data;
      setForm({
        title: detail.title ?? '',
        slug: detail.slug ?? '',
        subjectSlug: detail.subjectSlug ?? '',
        description: detail.description ?? '',
        durationMins: Number(detail.durationMins) || 10,
        videoUrl: detail.videoUrl ?? '',
        icon: contentIconKey(detail.icon, 'video'),
        gradient: detail.gradient ?? DEFAULT_GRADIENT,
        order: Number(detail.order) || 0,
        status: detail.status ?? 'DRAFT',
        chapters: (detail.chapters ?? []).map((c: any) => `${c.at} | ${c.label}`).join('\n'),
      });
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not load video lesson.');
    }
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.title.trim() || !form.subjectSlug) {
      setFormError('Title and subject are required.');
      return;
    }
    setSaving(true);
    try {
      const chapters = splitLines(form.chapters)
        .map((line) => {
          const [at = '00:00', ...rest] = line.split('|').map((p) => p.trim());
          return { at, label: rest.join(' ').trim() };
        })
        .filter((chapter) => chapter.label);
      const payload = { ...form, durationMins: Number(form.durationMins) || 10, order: Number(form.order) || 0, chapters };
      if (editing) await elearnApi.patch('staff', `/videos/${editing.id}`, payload);
      else await elearnApi.post('staff', '/videos', payload);
      setOpen(false);
      await list.invalidate();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save video lesson.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async (video: any) => {
    if (!window.confirm(`Delete “${video.title}”? This cannot be undone.`)) return;
    setBusyId(video.id);
    setNotice(null);
    try {
      await elearnApi.del('staff', `/videos/${video.id}`);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(video.id);
        return next;
      });
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not delete video lesson.');
    } finally {
      setBusyId(null);
    }
  };

  const parsedPreview = parseVideoUrl(form.videoUrl.trim());
  const previewKindLabel =
    parsedPreview?.kind === 'youtube'
      ? 'YouTube video detected — chapter seeking works on the student watch page.'
      : parsedPreview?.kind === 'vimeo'
        ? 'Vimeo video detected — chapter seeking works on the student watch page.'
        : parsedPreview?.kind === 'file'
          ? 'Direct video file detected — it plays in the browser’s native player.'
          : form.videoUrl.trim()
            ? 'This link is not recognised as YouTube, Vimeo or a direct MP4/WebM file yet.'
            : 'Paste a YouTube, Vimeo or direct MP4/WebM link to preview it here.';

  return (
    <div>
      <PageHeader
        title="Video Lessons"
        description="Manage video lessons, descriptions and chapters. A YouTube, Vimeo or direct video link plays on the public video lesson page."
        action={
          <>
            <button type="button" onClick={() => list.refetch()} className={btnGhost} disabled={list.isFetching}>
              <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
            </button>
            <button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> Add video</button>
          </>
        }
      />
      <ErrorBanner message={list.isError ? 'Could not load video lessons.' : null} />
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
          <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search video lessons…" className="sm:max-w-xs sm:flex-1" />
          <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">
            Search
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(event) => {
              setSubjectFilter(event.target.value);
              list.resetPage();
            }}
            aria-label="Filter videos by subject"
            className={FILTER_SELECT}
          >
            <option value="">All subjects</option>
            {subjects.map((subject: any) => (
              <option key={subject.id} value={subject.slug}>{subject.name}</option>
            ))}
          </select>
          <StatusFilter
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              list.resetPage();
            }}
          />
          {(searchInput || query || statusFilter !== 'ALL' || subjectFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setQuery('');
                setStatusFilter('ALL');
                setSubjectFilter('');
                list.resetPage();
              }}
              className="min-h-10 rounded border border-line px-3 text-xs font-bold text-muted hover:text-ink"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <ContentBulkBar selected={selected} clearSelection={() => setSelected(new Set())} run={bulk.run} busy={bulk.busy} />

      {list.isPending ? (
        <ElearnListSkeleton rows={6} filters={false} />
      ) : list.rows.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">No video lessons match your filters.</div>
      ) : (
        <>
          <div className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold text-muted">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all videos on this page" className="h-4 w-4 accent-brand-700" />
            Select all on this page
          </div>
          <div className={`grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${list.isFetching ? 'opacity-60' : ''}`}>
            {list.rows.map((video: any) => {
              const parsed = parseVideoUrl(video.videoUrl);
              return (
                <article key={video.id} className="flex flex-col overflow-hidden rounded border border-line bg-white">
                  <div className={`relative flex h-32 items-center justify-center overflow-hidden bg-gradient-to-br ${video.gradient}`}>
                    {parsed?.thumbnailUrl ? (
                      <img src={parsed.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <ElearnIcon name={contentIconKey(video.icon, 'video')} size={34} strokeWidth={1.6} className="text-white" />
                    )}
                    <label className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded bg-white/90 shadow">
                      <input
                        type="checkbox"
                        checked={selected.has(video.id)}
                        onChange={() => toggle(video.id)}
                        aria-label={`Select ${video.title}`}
                        className="h-4 w-4 accent-brand-700"
                      />
                    </label>
                    <span className="absolute right-2 top-2 rounded bg-black/60 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                      {parsed?.kind === 'youtube' ? 'YouTube' : parsed?.kind === 'vimeo' ? 'Vimeo' : parsed?.kind === 'file' ? 'Video file' : 'No video'}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-brand-700">{video.subjectName}</p>
                      <StatusPill status={video.status} />
                    </div>
                    <h3 className="mt-1 text-sm font-extrabold leading-snug text-ink">{video.title}</h3>
                    <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{video.description || 'No description.'}</p>
                    <p className="mt-2 text-[10px] font-semibold text-muted">{video.durationMins} min · {video.chapters?.length ?? 0} chapters · {video.views} views</p>
                    <div className="mt-3 border-t border-line pt-3">
                      <RowActions onEdit={() => openEdit(video)} onDelete={() => remove(video)} busy={busyId === video.id} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <ElearnPager
            className="mt-3 rounded border border-line bg-white"
            total={list.total}
            page={list.page}
            pageCount={list.pageCount}
            limit={list.limit}
            onPage={list.setPage}
            onLimit={list.setLimit}
            disabled={list.isFetching}
            noun="video(s)"
          />
        </>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit video lesson' : 'Add video lesson'}
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="video-form" disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create video lesson'}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="video-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
            <Field label="Title"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} required /></Field>
            <Field label="Slug (optional)"><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="auto from title" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Subject">
              <select value={form.subjectSlug} onChange={(e) => setForm({ ...form, subjectSlug: e.target.value })} className={inputCls} required>
                <option value="" disabled>Choose subject</option>
                {subjects.map((subject: any) => <option key={subject.id} value={subject.slug}>{subject.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Duration (min)"><input type="number" min={1} value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })} className={inputCls} /></Field>
              <Field label="Order"><input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={inputCls} /></Field>
            </div>
          </div>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className={textareaCls} /></Field>
          <Field
            label="Video URL (YouTube, Vimeo or direct MP4/WebM)"
            hint="YouTube links (watch, youtu.be, Shorts, Live, embed), Vimeo links and direct MP4/WebM URLs are supported."
          >
            <input
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              className={inputCls}
              placeholder="https://www.youtube.com/watch?v=…"
            />
          </Field>
          <div>
            <p className="text-xs font-bold text-ink">Student player preview</p>
            <div className="mt-1.5">
              <ElearnVideoPlayer
                url={form.videoUrl.trim() || undefined}
                title={form.title || 'Video lesson preview'}
                gradient={form.gradient}
                icon={form.icon}
                subjectIcon={subjectIconKey(form.subjectSlug, undefined)}
              />
            </div>
            <p className={`mt-1.5 text-[11px] ${form.videoUrl.trim() && (!parsedPreview || parsedPreview.kind === 'unknown') ? 'font-semibold text-amber-700' : 'text-muted'}`}>
              {previewKindLabel}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Icon"><IconSelect value={form.icon} onChange={(icon) => setForm({ ...form, icon })} /></Field>
            <Field label="Gradient"><input value={form.gradient} onChange={(e) => setForm({ ...form, gradient: e.target.value })} className={inputCls} /></Field>
          </div>
          <Field label="Chapters" hint="One per line: mm:ss | Chapter label"><textarea value={form.chapters} onChange={(e) => setForm({ ...form, chapters: e.target.value })} rows={4} className={textareaCls} placeholder="00:00 | Introduction" /></Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
              <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
            </select>
          </Field>
        </form>
      </SlideOver>
    </div>
  );
};

// ─── News & study tips ─────────────────────────────────────────────────────────

const NewsEditor = lazy(() => import('@/lib/mdxEditor').then((m) => ({ default: m.NewsEditor })));

const NEWS_DRAFT_KEY = 'lwu_elearn_news_draft';
const NEWS_CATEGORIES = ['Study Skills', 'Exam Tips', 'Subject Guide', 'Announcements', 'School News'];

interface ArticleDraft {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  icon: string;
  gradient: string;
  readMins: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  body: string;
  coverUrl: string;
  editingId: string | null;
}

const EMPTY_ARTICLE_DRAFT: ArticleDraft = {
  title: '',
  slug: '',
  excerpt: '',
  category: 'Study Skills',
  icon: 'newspaper',
  gradient: 'from-brand-600 to-teal-800',
  readMins: 3,
  status: 'DRAFT',
  body: '',
  coverUrl: '',
  editingId: null,
};

const readSavedArticleDraft = (): ArticleDraft => {
  try {
    const raw = sessionStorage.getItem(NEWS_DRAFT_KEY);
    if (!raw) return EMPTY_ARTICLE_DRAFT;
    return { ...EMPTY_ARTICLE_DRAFT, ...(JSON.parse(raw) as Partial<ArticleDraft>) };
  } catch {
    return EMPTY_ARTICLE_DRAFT;
  }
};

const formatArticleDate = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const ElearnNewsPage = () => {
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);

  const [draft, setDraft] = useState<ArticleDraft>(readSavedArticleDraft);
  const [editorKey, setEditorKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [coverBusy, setCoverBusy] = useState(false);
  const [preview, setPreview] = useState<ArticleDraft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const hydratedRef = useRef(false);

  const list = useElearnPagedList<any>(
    ['elearn-news', query, categoryFilter, statusFilter],
    '/news',
    {
      q: query || undefined,
      category: categoryFilter || undefined,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
    },
    { initialLimit: 10 },
  );
  const bulk = useBulkAction('/news/bulk', list.invalidate, selected, () => setSelected(new Set()), setBulkNotice);

  // Autosave the composer draft (including an uploaded cover image).
  useEffect(() => {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      return;
    }
    try {
      sessionStorage.setItem(NEWS_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* private mode or quota — saving still works */
    }
  }, [draft]);

  const setDraftField = <K extends keyof ArticleDraft>(key: K, value: ArticleDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const clearDraft = () => {
    setDraft(EMPTY_ARTICLE_DRAFT);
    setFormError(null);
    setEditorKey((key) => key + 1);
    try {
      sessionStorage.removeItem(NEWS_DRAFT_KEY);
    } catch {
      /* ignore */
    }
  };

  const startEdit = (article: any) => {
    setNotice(null);
    setFormError(null);
    setDraft({
      title: article.title ?? '',
      slug: article.slug ?? '',
      excerpt: article.excerpt ?? '',
      category: article.category ?? 'Study Skills',
      icon: contentIconKey(article.icon, 'newspaper'),
      gradient: article.gradient ?? 'from-brand-600 to-teal-800',
      readMins: Number(article.readMins) || 3,
      status: (article.status as ArticleDraft['status']) || 'DRAFT',
      body: typeof article.body === 'string' ? article.body : '',
      coverUrl: article.coverUrl ?? '',
      editingId: article.id,
    });
    setEditorKey((key) => key + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setNotice(null);
    if (!draft.title.trim()) return setFormError('Title is required.');
    if (!draft.body.trim()) return setFormError('Write the article content first.');
    setSaving(true);
    try {
      const payload = {
        title: draft.title.trim(),
        slug: draft.slug.trim() || undefined,
        excerpt: draft.excerpt.trim(),
        category: draft.category.trim() || 'Study Skills',
        icon: draft.icon,
        gradient: draft.gradient,
        readMins: Number(draft.readMins) || 3,
        status: draft.status,
        body: draft.body,
        coverUrl: draft.coverUrl.trim() || null,
      };
      if (draft.editingId) await elearnApi.patch('staff', `/news/${draft.editingId}`, payload);
      else await elearnApi.post('staff', '/news', payload);
      const wasEditing = Boolean(draft.editingId);
      setNotice(
        draft.status === 'PUBLISHED'
          ? wasEditing
            ? 'Article changes published.'
            : 'Article published to News & Study Tips.'
          : wasEditing
            ? 'Article saved.'
            : 'Draft saved. Publish it when it is ready.',
      );
      clearDraft();
      await list.invalidate();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save article.');
    } finally {
      setSaving(false);
    }
  };

  const onCoverFile = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);
    setCoverBusy(true);
    try {
      const { dataUrl } = await compressImageFile(file, { maxDim: 1200, quality: 0.8 });
      if (dataUrl.length > 1_900_000) {
        throw new Error('That cover image is too large after compression. Try a smaller or simpler image.');
      }
      setDraftField('coverUrl', dataUrl);
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not process that cover image.');
    } finally {
      setCoverBusy(false);
    }
  };

  const togglePublish = async (article: any) => {
    setBusyId(article.id);
    setBulkNotice(null);
    try {
      await elearnApi.patch('staff', `/news/${article.id}`, {
        status: article.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
      });
      await list.invalidate();
    } catch (err: any) {
      setBulkNotice(err?.message ?? 'Could not update article status.');
    } finally {
      setBusyId(null);
    }
  };

  const removeArticle = async (article: any) => {
    if (!window.confirm(`Delete “${article.title}”? This cannot be undone.`)) return;
    setBusyId(article.id);
    setBulkNotice(null);
    try {
      await elearnApi.del('staff', `/news/${article.id}`);
      if (draft.editingId === article.id) clearDraft();
      await list.invalidate();
    } catch (err: any) {
      setBulkNotice(err?.message ?? 'Could not delete article.');
    } finally {
      setBusyId(null);
    }
  };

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

  const editing = draft.editingId !== null;
  const categories = NEWS_CATEGORIES.includes(draft.category) ? NEWS_CATEGORIES : [...NEWS_CATEGORIES, draft.category];
  const previewDate = formatArticleDate(new Date().toISOString()) || 'Today';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Content"
        title="News & Study Tips"
        description="Write exam guides, study tips and Elearn announcements. Published articles appear on /elearning/news — hidden ones disappear from the public site."
        action={
          <button
            type="button"
            onClick={() => list.refetch()}
            className={btnGhost}
            disabled={list.isFetching}
          >
            <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
          </button>
        }
      />
      {notice && (
        <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {notice}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[.95fr_1.05fr]">
        <Card className="p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">{editing ? 'Edit' : 'Compose'}</p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-ink">{editing ? 'Edit article' : 'New article'}</h2>
          <p className="mt-1 text-xs text-muted">Drafts are saved in this browser automatically until you publish or clear them.</p>
          <ErrorBanner message={formError} />
          <form className="mt-4 space-y-4" onSubmit={save}>
            <Field label="Title">
              <input
                required
                value={draft.title}
                onChange={(event) => setDraftField('title', event.target.value)}
                placeholder="e.g. How to revise for WAEC Mathematics"
                className={inputCls}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-[1.4fr_.8fr_.8fr]">
              <Field label="Category">
                <select
                  value={draft.category}
                  onChange={(event) => setDraftField('category', event.target.value)}
                  className={inputCls}
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </Field>
              <Field label="Read mins">
                <input
                  type="number"
                  min={1}
                  value={draft.readMins}
                  onChange={(event) => setDraftField('readMins', Number(event.target.value) || 1)}
                  className={inputCls}
                />
              </Field>
              <Field label="Status">
                <select
                  value={draft.status}
                  onChange={(event) => setDraftField('status', event.target.value as ArticleDraft['status'])}
                  className={inputCls}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </Field>
            </div>
            <Field label="Excerpt (short summary)">
              <textarea
                rows={2}
                value={draft.excerpt}
                onChange={(event) => setDraftField('excerpt', event.target.value)}
                placeholder="One or two sentences shown on cards and under the title…"
                className={textareaCls}
              />
            </Field>
            <div>
              <p className="text-xs font-bold text-ink">Content</p>
              <div className="mt-1.5 overflow-hidden rounded border border-line bg-white">
                <Suspense fallback={<div className="px-3 py-4"><LoadingBlock label="Loading editor…" /></div>}>
                  <NewsEditor
                    key={editorKey}
                    initialValue={draft.body}
                    onChange={(markdown) => setDraftField('body', markdown)}
                  />
                </Suspense>
              </div>
              <p className="mt-1 text-[11px] text-muted">Markdown is supported — headings, lists, links, tables and images render on the public article page.</p>
            </div>
            <div className="rounded border border-line bg-cream/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-ink">
                  Cover image {draft.coverUrl && <span className="font-semibold text-emerald-700">selected</span>}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded border border-line bg-white px-3 text-[11px] font-extrabold text-brand-800 hover:border-brand-500">
                    <ImagePlus size={13} aria-hidden="true" /> {coverBusy ? 'Processing…' : 'Upload image'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(event) => {
                        void onCoverFile(event.target.files?.[0]);
                        event.target.value = '';
                      }}
                    />
                  </label>
                  {draft.coverUrl && (
                    <button
                      type="button"
                      onClick={() => setDraftField('coverUrl', '')}
                      className="inline-flex min-h-9 items-center gap-1 rounded border border-line bg-white px-2.5 text-[11px] font-bold text-rose-700 hover:border-rose-300"
                    >
                      <X size={12} aria-hidden="true" /> Remove
                    </button>
                  )}
                </div>
              </div>
              <input
                value={draft.coverUrl.startsWith('data:') ? '' : draft.coverUrl}
                onChange={(event) => setDraftField('coverUrl', event.target.value)}
                placeholder="Or paste an image URL (https://…)"
                className={`${inputCls} mt-2`}
              />
              {draft.coverUrl && (
                <img
                  src={draft.coverUrl}
                  alt="Cover preview"
                  className="mt-2.5 h-28 w-full rounded border border-line bg-white object-cover"
                />
              )}
              <p className="mt-1.5 text-[10px] text-muted">Images are resized in the browser before upload (max ~1200px, JPEG). Without a cover the article uses its icon and gradient.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Card icon">
                <IconSelect value={draft.icon} onChange={(icon) => setDraftField('icon', icon)} />
              </Field>
              <Field label="Card gradient">
                <input
                  value={draft.gradient}
                  onChange={(event) => setDraftField('gradient', event.target.value)}
                  className={inputCls}
                  placeholder="from-brand-600 to-teal-800"
                />
              </Field>
            </div>
            <Field label="Slug (optional)" hint={editing ? 'Changing the slug changes the public article URL.' : 'Leave blank to generate from the title.'}>
              <input
                value={draft.slug}
                onChange={(event) => setDraftField('slug', event.target.value)}
                className={inputCls}
                placeholder="auto from title"
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="min-h-11 flex-1 rounded bg-brand-900 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? 'Saving…' : editing ? 'Save changes' : draft.status === 'PUBLISHED' ? 'Publish article' : 'Save article'}
              </button>
              <button
                type="button"
                onClick={() => setPreview({ ...draft })}
                className="inline-flex min-h-11 items-center rounded border border-line bg-white px-5 py-3 text-sm font-bold text-ink hover:border-brand-500 hover:text-brand-700"
              >
                <Eye size={16} className="mr-2" aria-hidden="true" /> Preview
              </button>
              {(editing || draft.title || draft.body || draft.coverUrl) && (
                <button
                  type="button"
                  onClick={clearDraft}
                  className="min-h-11 rounded border border-line bg-white px-5 py-3 text-sm font-bold text-muted hover:text-ink"
                >
                  {editing ? 'Cancel edit' : 'Clear draft'}
                </button>
              )}
            </div>
          </form>
        </Card>

        <Card>
          <CardHead title={query || categoryFilter || statusFilter !== 'ALL' ? 'Matching articles' : 'Published'} sub={`${list.total} article(s)`} />
          <form
            className="flex flex-wrap gap-2 border-b border-line px-5 py-4"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(searchInput.trim());
              list.resetPage();
            }}
          >
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title, excerpt or category…"
              aria-label="Search articles"
              className="min-h-11 w-full max-w-xs rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
            />
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                list.resetPage();
              }}
              aria-label="Filter by category"
              className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
            >
              <option value="">All categories</option>
              {NEWS_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                list.resetPage();
              }}
              aria-label="Filter by status"
              className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
            >
              <option value="ALL">All statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">
              Search
            </button>
            {(searchInput || query || categoryFilter || statusFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setQuery('');
                  setCategoryFilter('');
                  setStatusFilter('ALL');
                  list.resetPage();
                }}
                className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
              >
                Reset
              </button>
            )}
          </form>

          <div className="px-5 pt-4">
            {bulkNotice && (
              <p role="status" className="mb-3 rounded border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">
                {bulkNotice}
              </p>
            )}
            <ContentBulkBar
              selected={selected}
              clearSelection={() => setSelected(new Set())}
              run={bulk.run}
              busy={bulk.busy}
            />
            {list.rows.length > 1 && (
              <label className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-muted">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all articles on this page" className="h-4 w-4 accent-brand-700" />
                Select all on this page
              </label>
            )}
          </div>

          {list.isPending ? (
            <div className="px-5 pb-5"><ElearnListSkeleton rows={4} filters={false} /></div>
          ) : list.isError ? (
            <div className="px-5 pb-5"><ErrorBanner message="Could not load articles." /></div>
          ) : list.rows.length === 0 ? (
            <div className="px-5 pb-5">
              <div className="border border-dashed border-line px-5 py-10 text-center text-sm text-muted">
                {query || categoryFilter || statusFilter !== 'ALL' ? 'No articles match your filters.' : 'No articles yet. Compose the first one on the left.'}
              </div>
            </div>
          ) : (
            <>
              <ul className={`divide-y divide-line border-t border-line transition-opacity ${list.isFetching ? 'opacity-60' : ''}`}>
                {list.rows.map((article: any) => {
                  const published = article.status === 'PUBLISHED';
                  return (
                    <li key={article.id} className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selected.has(article.id)}
                          onChange={() => toggle(article.id)}
                          aria-label={`Select ${article.title}`}
                          className="mt-1 h-4 w-4 shrink-0 accent-brand-700"
                        />
                        {article.coverUrl ? (
                          <img src={article.coverUrl} alt="" className="hidden h-16 w-20 shrink-0 rounded border border-line object-cover sm:block" />
                        ) : (
                          <span className={`hidden h-16 w-20 shrink-0 items-center justify-center rounded bg-gradient-to-br sm:flex ${article.gradient}`}>
                            <ElearnIcon name={contentIconKey(article.icon, 'newspaper')} size={22} className="text-white" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Pill tone="sky">{article.category}</Pill>
                            <span className="text-xs text-muted">{formatArticleDate(article.rawDate ?? article.createdAt)}</span>
                            {published ? (
                              <StatusPill status="PUBLISHED" />
                            ) : (
                              <StatusPill status={article.status ?? 'DRAFT'} />
                            )}
                          </div>
                          <h3 className="mt-1.5 font-display text-sm font-extrabold leading-snug text-ink">{article.title}</h3>
                          {article.excerpt && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{article.excerpt}</p>}
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setPreview({ ...EMPTY_ARTICLE_DRAFT, ...article, status: article.status, editingId: null })}
                              className="inline-flex items-center rounded border border-line px-3 py-1.5 text-xs font-bold hover:border-brand-500 hover:text-brand-700"
                            >
                              <Eye size={14} className="mr-1" aria-hidden="true" /> Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(article)}
                              className="inline-flex items-center rounded border border-line px-3 py-1.5 text-xs font-bold hover:border-brand-500 hover:text-brand-700"
                            >
                              <Pencil size={14} className="mr-1" aria-hidden="true" /> Edit
                            </button>
                            <button
                              type="button"
                              disabled={busyId === article.id}
                              onClick={() => togglePublish(article)}
                              className="rounded border border-line px-3 py-1.5 text-xs font-bold hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
                            >
                              {published ? 'Hide' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === article.id}
                              onClick={() => removeArticle(article)}
                              className="rounded border border-line px-3 py-1.5 text-xs font-bold text-rose-700 hover:border-rose-300 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <ElearnPager
                total={list.total}
                page={list.page}
                pageCount={list.pageCount}
                limit={list.limit}
                onPage={list.setPage}
                onLimit={list.setLimit}
                disabled={list.isFetching}
                noun="article(s)"
              />
            </>
          )}
        </Card>
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Article preview"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreview(null);
          }}
        >
          <div className="w-full max-w-3xl overflow-hidden rounded border border-line bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">Public preview</p>
                <h3 className="truncate font-display text-base font-extrabold text-ink">{preview.title || 'Untitled article'}</h3>
              </div>
              <button type="button" onClick={() => setPreview(null)} className={btnGhost}>
                <X size={14} aria-hidden="true" /> Close
              </button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto">
              <header
                className={`relative flex min-h-40 flex-col justify-end overflow-hidden bg-gradient-to-br p-5 text-white sm:min-h-48 sm:p-7 ${preview.coverUrl ? 'bg-brand-900' : preview.gradient}`}
                style={
                  preview.coverUrl
                    ? {
                        backgroundImage: `linear-gradient(90deg, rgba(4,46,26,.94) 0%, rgba(4,58,33,.72) 55%, rgba(4,58,33,.28) 100%), url(${preview.coverUrl})`,
                        backgroundPosition: 'center',
                        backgroundSize: 'cover',
                      }
                    : undefined
                }
              >
                <span className="inline-flex w-fit items-center rounded bg-white/20 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] backdrop-blur">
                  {preview.category}
                </span>
                <h1 className="mt-2.5 max-w-2xl font-display text-2xl font-extrabold leading-tight">{preview.title || 'Untitled article'}</h1>
                <p className="mt-2 text-[11px] font-semibold text-white/85">
                  {previewDate} · {preview.readMins || 3} min read · Learnwithuncletee
                </p>
              </header>
              <div className="p-5 sm:p-7">
                {preview.excerpt && (
                  <p className="border-l-4 border-brand-400 bg-brand-50/60 px-4 py-3 text-sm font-semibold leading-relaxed text-brand-900">
                    {preview.excerpt}
                  </p>
                )}
                <div className="mt-5">
                  {preview.body.trim() ? (
                    <ArticleBody markdown={preview.body} />
                  ) : (
                    <p className="text-sm text-muted">No content written yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
