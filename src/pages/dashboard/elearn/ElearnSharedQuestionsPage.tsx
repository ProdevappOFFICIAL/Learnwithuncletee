import { Suspense, lazy, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Eye, Link2, Pencil, Plus, RefreshCw, Trash2, Unlink, X } from 'lucide-react';
import { ROUTES } from '@/routes/paths';
import { elearnApi } from '@/lib/elearnApi';
import {
  btnGhost,
  btnPrimary,
  ErrorBanner,
  Field,
  inputCls,
  LoadingBlock,
  PageHeader,
  SearchField,
  SlideOver,
  StatusPill,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';
import { ElearnPager, useElearnPagedList } from '@/components/elearn-admin/ElearnListUI';
import { ElearnListSkeleton } from '@/components/ui/PageSkeletons';
import { RichText } from '@/elearning/components/RichText';

const RichEditor = lazy(() => import('@/lib/mdxEditor').then((m) => ({ default: m.RichEditor })));

const inputFilter =
  'min-h-10 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500';

const AssignQuestionsModal = ({
  shared,
  examTypeId,
  yearId,
  subjectSlug,
  onClose,
  onChanged,
}: {
  shared: any;
  examTypeId: string;
  yearId: string;
  subjectSlug: string;
  onClose: () => void;
  onChanged: () => void;
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const list = useElearnPagedList<any>(
    ['elearn-shared-assign', shared.id, examTypeId, yearId, subjectSlug, query],
    '/questions',
    {
      examTypeId,
      examYearId: yearId,
      subject: subjectSlug,
      q: query || undefined,
    },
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
  const assign = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await elearnApi.post<any>('staff', `/shared-contents/${shared.id}/questions`, {
        questionIds: [...selected],
        action: 'assign',
      });
      const failed = res.data?.failed ?? [];
      if (failed.length) {
        setNotice(`${res.data?.succeeded?.length ?? 0} assigned · ${failed.length} skipped (${failed[0]?.message ?? ''}).`);
      } else {
        setNotice(`${res.data?.succeeded?.length ?? selected.size} question(s) assigned.`);
      }
      setSelected(new Set());
      await list.invalidate();
      onChanged();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not assign questions.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Assign questions">
      <div className="w-full max-w-3xl rounded border border-line bg-white shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">Assign questions</p>
            <h3 className="truncate font-display text-base font-extrabold text-ink">{shared.title}</h3>
          </div>
          <button type="button" onClick={onClose} className={btnGhost}><X size={14} aria-hidden="true" /> Close</button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-4">
          {notice && <p role="status" className="mb-3 rounded border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">{notice}</p>}
          <form
            className="mb-3 flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(searchInput.trim());
              list.resetPage();
            }}
          >
            <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search questions…" className="sm:flex-1" />
            <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">Search</button>
          </form>
          {list.isPending ? (
            <ElearnListSkeleton rows={3} filters={false} />
          ) : list.rows.length === 0 ? (
            <p className="rounded border border-dashed border-line px-4 py-8 text-center text-sm text-muted">No questions found in this scope.</p>
          ) : (
            <>
              <label className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-muted">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} className="h-4 w-4 accent-brand-700" />
                Select all on this page
              </label>
              <ul className="divide-y divide-line rounded border border-line">
                {list.rows.map((question: any) => (
                  <li key={question.id} className="flex items-start gap-2.5 px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={selected.has(question.id)}
                      onChange={() => toggle(question.id)}
                      aria-label={`Select question ${String(question.question ?? '').slice(0, 40)}`}
                      className="mt-1 h-4 w-4 shrink-0 accent-brand-700"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-semibold text-ink">{String(question.question ?? '').replace(/\[\[blank:\d+\]\]/g, '____').slice(0, 260)}</p>
                      <p className="mt-0.5 text-[10px] font-semibold text-muted">
                        {question.questionFormatLabel} · {question.topic || 'No topic'}
                        {question.sharedContentId === shared.id ? ' · Already linked' : question.sharedContent ? ` · Linked to “${question.sharedContent.title}”` : ''}
                      </p>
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
                noun="question(s)"
              />
            </>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3.5">
          <span className="text-xs font-semibold text-muted">{selected.size} selected</span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
            <button type="button" onClick={() => void assign()} disabled={busy || selected.size === 0} className={btnPrimary}>
              <Link2 size={14} aria-hidden="true" /> {busy ? 'Assigning…' : `Assign ${selected.size} selected`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const LinkedQuestionsModal = ({ shared, onClose, onChanged }: { shared: any; onClose: () => void; onChanged: () => void }) => {
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const list = useElearnPagedList<any>(
    ['elearn-shared-linked', shared.id],
    '/questions',
    { sharedContentId: shared.id },
    { initialLimit: 20 },
  );
  const unassign = async (questionId: string) => {
    setBusyId(questionId);
    setNotice(null);
    try {
      await elearnApi.post('staff', `/shared-contents/${shared.id}/questions`, { questionIds: [questionId], action: 'unassign' });
      await list.invalidate();
      onChanged();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not unassign question.');
    } finally {
      setBusyId(null);
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Linked questions">
      <div className="w-full max-w-2xl rounded border border-line bg-white shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">Linked questions</p>
            <h3 className="truncate font-display text-base font-extrabold text-ink">{shared.title}</h3>
          </div>
          <button type="button" onClick={onClose} className={btnGhost}><X size={14} aria-hidden="true" /> Close</button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-4">
          {notice && <p role="status" className="mb-3 rounded border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">{notice}</p>}
          {list.isPending ? (
            <ElearnListSkeleton rows={3} filters={false} />
          ) : list.rows.length === 0 ? (
            <p className="rounded border border-dashed border-line px-4 py-8 text-center text-sm text-muted">No questions are linked to this shared question.</p>
          ) : (
            <ul className="divide-y divide-line rounded border border-line">
              {list.rows.map((question: any) => (
                <li key={question.id} className="flex items-start gap-3 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-semibold text-ink">{String(question.question ?? '').replace(/\[\[blank:\d+\]\]/g, '____').slice(0, 260)}</p>
                    <p className="mt-0.5 text-[10px] font-semibold text-muted">
                      {question.examTypeName} {question.examYear} · {question.questionFormatLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void unassign(question.id)}
                    disabled={busyId === question.id}
                    className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-300 disabled:opacity-50"
                  >
                    <Unlink size={11} aria-hidden="true" /> Unassign
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export const ElearnSharedQuestionsPage = () => {
  const { examTypeId, yearId, subjectSlug } = useParams<{
    examTypeId: string;
    yearId: string;
    subjectSlug: string;
  }>();
  const { data: examTypes = [] } = useElearnStaffList<any>('/exam-types');
  const { data: years = [] } = useElearnStaffList<any>(examTypeId ? `/exam-types/${examTypeId}/years` : null);
  const { data: subjects = [] } = useElearnStaffList<any>(
    examTypeId && yearId
      ? `/question-bank/subjects?examTypeId=${encodeURIComponent(examTypeId)}&yearId=${encodeURIComponent(yearId)}`
      : null,
  );
  const examType = examTypes.find((item: any) => item.id === examTypeId);
  const year = years.find((item: any) => item.id === yearId);
  const subject = subjects.find((item: any) => item.slug === subjectSlug);
  const landingHref = `${ROUTES.elearnQuestions}/${examTypeId}/${yearId}/${subjectSlug}`;

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [scopeFilter, setScopeFilter] = useState<'year' | 'all'>('year');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ title: '', caption: '', body: '', status: 'PUBLISHED' });
  const [editorKey, setEditorKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<any | null>(null);
  const [assignTarget, setAssignTarget] = useState<any | null>(null);
  const [linkedTarget, setLinkedTarget] = useState<any | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = useElearnPagedList<any>(
    ['elearn-shared-contents', examTypeId ?? '', yearId ?? '', subjectSlug ?? '', query, statusFilter, scopeFilter],
    '/shared-contents',
    {
      subjectSlug,
      scope: scopeFilter,
      examTypeId: scopeFilter === 'year' ? examTypeId : undefined,
      examYearId: scopeFilter === 'year' ? yearId : undefined,
      q: query || undefined,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
    },
    { initialLimit: 10 },
  );

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', caption: '', body: '', status: 'PUBLISHED' });
    setFormError(null);
    setEditorKey((value) => value + 1);
    setOpen(true);
  };
  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      title: item.title ?? '',
      caption: item.caption ?? '',
      body: item.body ?? '',
      status: item.status ?? 'PUBLISHED',
    });
    setFormError(null);
    setEditorKey((value) => value + 1);
    setOpen(true);
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.title.trim()) return setFormError('Title is required.');
    if (!form.body.trim()) return setFormError('Add the shared passage, diagram or data first.');
    setSaving(true);
    try {
      const payload = {
        ...form,
        subjectSlug,
        ...(editing ? {} : { examTypeId, examYearId: yearId }),
      };
      if (editing) await elearnApi.patch('staff', `/shared-contents/${editing.id}`, payload);
      else await elearnApi.post('staff', '/shared-contents', payload);
      setOpen(false);
      setNotice(editing ? 'Shared question updated.' : 'Shared question created.');
      await list.invalidate();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save shared question.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async (item: any) => {
    if (!window.confirm(`Delete “${item.title}”? Shared questions linked to questions cannot be deleted until unassigned.`)) return;
    setBusyId(item.id);
    setNotice(null);
    try {
      await elearnApi.del('staff', `/shared-contents/${item.id}`);
      setNotice('Shared question deleted.');
      await list.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not delete shared question.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <Link to={landingHref} className="text-xs font-bold text-brand-700 hover:underline">
          ← Back to subject
        </Link>
      </div>
      <PageHeader
        eyebrow={`${examType?.name ?? 'Exam'} ${year?.label ?? year?.year ?? ''} · ${subject?.name ?? subjectSlug ?? 'Subject'}`}
        title="Shared Questions"
        description="Create reusable passages, diagrams, tables or data once, then assign several questions to the same shared object. Students see it automatically before each linked question."
        action={
          <>
            <button type="button" onClick={() => list.refetch()} className={btnGhost} disabled={list.isFetching}>
              <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
            </button>
            <button type="button" onClick={openCreate} className={btnPrimary}>
              <Plus size={14} aria-hidden="true" /> New shared question
            </button>
          </>
        }
      />
      <ErrorBanner message={list.isError ? 'Could not load shared questions.' : null} />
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
          <SearchField value={searchInput} onChange={setSearchInput} placeholder="Search shared questions…" className="sm:max-w-xs sm:flex-1" />
          <button type="submit" className="min-h-10 rounded bg-brand-900 px-4 text-xs font-bold text-white hover:bg-brand-700">Search</button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={scopeFilter}
            onChange={(event) => {
              setScopeFilter(event.target.value as 'year' | 'all');
              list.resetPage();
            }}
            aria-label="Filter shared questions by exam year"
            className={inputFilter}
          >
            <option value="year">This exam year</option>
            <option value="all">All years</option>
          </select>
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              list.resetPage();
            }}
            aria-label="Filter shared questions by status"
            className={inputFilter}
          >
            <option value="ALL">All statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
          {(searchInput || query || statusFilter !== 'ALL' || scopeFilter !== 'year') && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setQuery('');
                setStatusFilter('ALL');
                setScopeFilter('year');
                list.resetPage();
              }}
              className="min-h-10 rounded border border-line px-3 text-xs font-bold text-muted hover:text-ink"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {list.isPending ? (
        <ElearnListSkeleton rows={4} filters={false} />
      ) : list.rows.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No shared questions yet. Create one for passages, diagrams, tables or data reused by several questions.
        </div>
      ) : (
        <>
          <div className={`space-y-3 transition-opacity ${list.isFetching ? 'opacity-60' : ''}`}>
            {list.rows.map((item: any) => (
              <article key={item.id} className="rounded border border-line bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-extrabold text-ink">{item.title}</h3>
                      <StatusPill status={item.status} />
                      {scopeFilter === 'all' && (
                        <span className="rounded bg-cream px-2 py-0.5 text-[10px] font-extrabold text-muted">
                          {item.examYearLabel ? `${item.examTypeName || 'Exam'} ${item.examYearLabel}` : 'Subject-wide'}
                        </span>
                      )}
                      <span className="rounded bg-cream px-2 py-0.5 text-[10px] font-extrabold text-brand-800">
                        {item.questionCount ?? 0} linked question{item.questionCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    {item.caption && <p className="mt-1 text-xs text-muted">{item.caption}</p>}
                    {item.body && (
                      <div className="mt-2 max-h-24 overflow-hidden rounded border border-line bg-cream/30 p-2.5 text-xs">
                        <RichText content={item.body} className="text-xs" />
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                  <button type="button" onClick={() => setPreview(item)} className={btnGhost}><Eye size={13} aria-hidden="true" /> Preview</button>
                  <button type="button" onClick={() => openEdit(item)} className={btnGhost}><Pencil size={13} aria-hidden="true" /> Edit</button>
                  <button type="button" onClick={() => setAssignTarget(item)} className={btnGhost}><Link2 size={13} aria-hidden="true" /> Assign questions</button>
                  {(item.questionCount ?? 0) > 0 && (
                    <button type="button" onClick={() => setLinkedTarget(item)} className={btnGhost}>
                      <Unlink size={13} aria-hidden="true" /> Linked ({item.questionCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void remove(item)}
                    disabled={busyId === item.id}
                    className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:border-rose-400 disabled:opacity-50"
                  >
                    <Trash2 size={13} aria-hidden="true" /> Delete
                  </button>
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
            noun="shared question(s)"
          />
        </>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit shared question' : 'New shared question'}
        description="Passages, diagrams, tables and data reused by multiple questions. Supports rich formatting, images and formulas."
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="shared-content-form" disabled={saving} className={btnPrimary}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create shared question'}
            </button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="shared-content-form" onSubmit={save} className="space-y-4">
          <div className="rounded border border-line bg-cream/40 px-3 py-2 text-xs font-semibold text-muted">
            Subject: <span className="font-extrabold text-ink">{subject?.name ?? subjectSlug}</span> · reusable across years and exam types for this subject.
          </div>
          <Field label="Title">
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              className={inputCls}
              placeholder="e.g. Passage for questions 1–5"
              required
            />
          </Field>
          <Field label="Caption / source (optional)">
            <input
              value={form.caption}
              onChange={(event) => setForm({ ...form, caption: event.target.value })}
              className={inputCls}
              placeholder="e.g. Adapted from a 2020 WAEC comprehension passage"
            />
          </Field>
          <div>
            <p className="text-xs font-bold text-ink">Content</p>
            <p className="mb-1.5 mt-0.5 text-[11px] text-muted">Use the toolbar for bold, italic, underline, lists, tables and links; add formulas with the Formula button and images with Add image.</p>
            <Suspense fallback={<LoadingBlock label="Loading editor…" />}>
              <RichEditor
                key={editorKey}
                initialValue={form.body}
                onChange={(markdown) => setForm((prev) => ({ ...prev, body: markdown }))}
                placeholder="Write the shared passage, data, table or description here…"
                allowImage
              />
            </Suspense>
          </div>
          <Field label="Status">
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className={inputCls}>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </Field>
        </form>
      </SlideOver>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Shared question preview">
          <div className="w-full max-w-2xl rounded border border-line bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">Student view</p>
                <h3 className="truncate font-display text-base font-extrabold text-ink">{preview.title}</h3>
              </div>
              <button type="button" onClick={() => setPreview(null)} className={btnGhost}><X size={14} aria-hidden="true" /> Close</button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-5">
              {preview.caption && <p className="mb-2 text-xs text-muted">{preview.caption}</p>}
              <RichText content={preview.body} />
            </div>
          </div>
        </div>
      )}

      {assignTarget && examTypeId && yearId && subjectSlug && (
        <AssignQuestionsModal
          shared={assignTarget}
          examTypeId={examTypeId}
          yearId={yearId}
          subjectSlug={subjectSlug}
          onClose={() => setAssignTarget(null)}
          onChanged={() => void list.invalidate()}
        />
      )}
      {linkedTarget && (
        <LinkedQuestionsModal
          shared={linkedTarget}
          onClose={() => setLinkedTarget(null)}
          onChanged={() => void list.invalidate()}
        />
      )}
    </div>
  );
};
