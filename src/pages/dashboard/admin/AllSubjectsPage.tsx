import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Modal, PageHeader, Pagination, Pill } from '@/components/dashboard/DashboardUI';
import { useAuth, useResource } from '@/context/AuthContext';
import { apiDelete, apiGet, apiPost, apiPut } from '@/lib/api';
import { usePagedList } from '@/lib/pagedQuery';
import type { ClassItem, SubjectItem } from '@/data/dashboard';
import { ROUTES } from '@/routes/paths';
import { BookOpen, CalendarDays, GraduationCap, HelpCircle, Layers, Pencil, Plus, Trash2 } from 'lucide-react';

const inputClass = 'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

const classLinkIds = (subject: SubjectItem) => {
  const ids = new Set<string>();
  for (const cls of subject.classes ?? []) {
    if (cls.id) ids.add(cls.id);
  }
  for (const link of subject.classSubjects ?? []) {
    const id = link.classId ?? link.class?.id;
    if (id) ids.add(id);
  }
  return [...ids];
};

const classLinkNames = (subject: SubjectItem) => {
  const names = new Set<string>();
  for (const cls of subject.classes ?? []) {
    if (cls.name) names.add(cls.name);
  }
  for (const link of subject.classSubjects ?? []) {
    if (link.class?.name) names.add(link.class.name);
  }
  return [...names];
};

export const AllSubjectsPage = () => {
  const { user } = useAuth();
  const [classFilter, setClassFilter] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const classes = useResource<ClassItem[]>('/classes', { limit: 200 });
  const subjects = usePagedList<SubjectItem>(
    ['all-subjects', classFilter, query],
    (page, limit) =>
      apiGet<SubjectItem[]>('/subjects', {
        classId: classFilter || undefined,
        searchTerm: query || undefined,
        page,
        limit,
      }),
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubjectItem | null>(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', active: true });
  const [pickedClassIds, setPickedClassIds] = useState<Set<string>>(new Set());
  const [classSearch, setClassSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredClasses = useMemo(() => {
    const term = classSearch.trim().toLowerCase();
    return (classes.data ?? []).filter((cls) => !term || cls.name.toLowerCase().includes(term));
  }, [classes.data, classSearch]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', code: '', description: '', active: true });
    setPickedClassIds(new Set());
    setClassSearch('');
    setNotice(null);
    setModalOpen(true);
  };

  const openEdit = (subject: SubjectItem) => {
    setEditing(subject);
    setForm({
      name: subject.name,
      code: subject.code ?? '',
      description: subject.description ?? '',
      active: subject.active ?? true,
    });
    setPickedClassIds(new Set(classLinkIds(subject)));
    setClassSearch('');
    setNotice(null);
    setModalOpen(true);
  };

  const toggleClass = (id: string) =>
    setPickedClassIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setNotice('Enter a subject name.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim() || null,
        description: form.description.trim() || null,
        active: form.active,
        classIds: [...pickedClassIds],
      };
      if (editing) {
        await apiPut(`/subjects/${editing.id}`, payload);
        setNotice(`"${form.name.trim()}" updated in the subject library.`);
      } else {
        await apiPost('/subjects', { ...payload, workspaceId: user?.workspaceId });
        setNotice(`"${form.name.trim()}" created in the subject library.`);
      }
      setModalOpen(false);
      setEditing(null);
      subjects.invalidate();
      classes.reload();
    } catch (err: any) {
      setNotice(err?.message ?? 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (subject: SubjectItem) => {
    if (
      !confirm(
        `Delete "${subject.name}" from the subject library?\n\nThis removes it from every class and exam and deletes its questions. This cannot be undone.`,
      )
    )
      return;
    try {
      await apiDelete(`/subjects/${subject.id}`);
      setNotice(`"${subject.name}" deleted from the library.`);
      subjects.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Exam & Test · Subject Library"
        title="Subject Library"
        text="The canonical list of subjects for the whole workspace. Classes choose which subjects they offer, and exams link to these records — one subject, many classes, many papers."
        actions={
          <>
            <Link
              to={ROUTES.adminAllExams}
              className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 py-2.5 text-sm font-bold hover:border-brand-500 hover:text-brand-700"
            >
              <GraduationCap aria-hidden="true" size={15} className="mr-2" /> All Exams
            </Link>
            <Link
              to={ROUTES.adminCalendar}
              className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 py-2.5 text-sm font-bold hover:border-brand-500 hover:text-brand-700"
            >
              <CalendarDays aria-hidden="true" size={15} className="mr-2" /> School Calendar
            </Link>
            <button type="button" onClick={openCreate} className="inline-flex min-h-11 items-center rounded bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
              <Plus aria-hidden="true" size={16} className="mr-2" /> New Subject
            </button>
          </>
        }
      />
      {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}

      <Card>
        <CardHead title="Canonical subjects" sub={`${subjects.total} shown · no exam required to create a subject`} />
        <form
          className="flex flex-wrap gap-2 border-b border-line px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(search);
            subjects.resetPage();
          }}
        >
          <select
            value={classFilter}
            onChange={(e) => { setClassFilter(e.target.value); subjects.resetPage(); }}
            aria-label="Filter by class"
            className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
          >
            <option value="">All classes</option>
            {(classes.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or code…" className="min-h-11 w-full max-w-xs rounded border border-line px-3 text-sm outline-none focus:border-brand-500" />
          <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">Search</button>
          {(search || classFilter) && (
            <button type="button" onClick={() => { setSearch(''); setQuery(''); setClassFilter(''); subjects.resetPage(); }} className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Reset
            </button>
          )}
        </form>
        {subjects.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={5} /></div>
        ) : subjects.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load subjects" onRetry={() => subjects.refetch()} /></div>
        ) : subjects.rows.length === 0 ? (
          <div className="px-5 py-5">
            <EmptyState message={query || classFilter ? 'No subjects match your filters.' : 'No subjects in the library yet — create the first one. You do not need an exam.'} />
          </div>
        ) : (
          <>
            <ul className={`divide-y divide-line transition-opacity ${subjects.isFetching ? 'opacity-60' : ''}`}>
              {subjects.rows.map((subject) => {
                const classNames = classLinkNames(subject);
                const examCount = subject._count?.exams ?? subject.exams?.length ?? 0;
                return (
                  <li key={subject.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                        <BookOpen size={18} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-extrabold text-ink">{subject.name}</span>
                          {subject.code && (
                            <span className="rounded border border-line bg-cream px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-800">
                              {subject.code}
                            </span>
                          )}
                          <Pill tone={subject.active === false ? 'amber' : 'emerald'}>
                            {subject.active === false ? 'Inactive' : 'Active'}
                          </Pill>
                        </div>
                        {subject.description && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">{subject.description}</p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span className="inline-flex items-center gap-1">
                            <Layers size={12} aria-hidden="true" />
                            {classNames.length === 0 ? 'No class linked' : classNames.join(' · ')}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1"><HelpCircle size={12} aria-hidden="true" /> {subject._count?.questions ?? 0} questions</span>
                          <span>·</span>
                          <span>{examCount} exam(s)</span>
                          <span>·</span>
                          <span>{subject._count?.classes ?? classNames.length} class(es)</span>
                        </div>
                      </div>
                    </div>
                    <span className="flex shrink-0 gap-2 border-t border-line pt-3 sm:border-t-0 sm:pt-0 sm:pl-4">
                      <button
                        type="button"
                        onClick={() => openEdit(subject)}
                        aria-label={`Edit ${subject.name} and its classes`}
                        title="Edit subject and link it to classes"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-3 text-xs font-bold hover:border-brand-500 hover:text-brand-700"
                      >
                        <Pencil aria-hidden="true" size={14} />
                        <span className="hidden sm:inline">Edit / classes</span>
                      </button>
                      <button type="button" onClick={() => remove(subject)} aria-label={`Delete ${subject.name}`} title="Delete from the library" className="rounded border border-line px-3 py-1.5 text-xs font-bold text-rose-700 hover:border-rose-300">
                        <Trash2 aria-hidden="true" size={14} />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <Pagination
              total={subjects.total}
              page={subjects.page}
              pageCount={subjects.pageCount}
              limit={subjects.limit}
              onPage={subjects.setPage}
              onLimit={subjects.setLimit}
              disabled={subjects.isFetching}
              noun="subject(s)"
            />
          </>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit library subject' : 'New library subject'} size="lg">
        <form onSubmit={save} className="space-y-4">
          <p className="text-xs leading-relaxed text-muted">
            This record is shared across the workspace. Link it to every class that offers it; exams
            then link to the same canonical subject.
          </p>
          <div className="grid gap-3 sm:grid-cols-[1.3fr_.7fr]">
            <label className="block text-sm font-semibold">Subject name
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Mathematics" required className={`${inputClass} text-sm`} />
            </label>
            <label className="block text-sm font-semibold">Code
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="MTH101" className={`${inputClass} font-mono text-sm`} />
            </label>
          </div>
          <label className="block text-sm font-semibold">Description
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this subject cover?" className="mt-2 w-full rounded border border-line bg-white px-3 py-3 text-sm outline-none focus:border-brand-500" />
          </label>
          <button
            type="button"
            role="switch"
            aria-checked={form.active}
            onClick={() => setForm({ ...form, active: !form.active })}
            className={`flex min-h-11 w-full items-center justify-between rounded border px-4 text-sm font-bold ${form.active ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-muted'}`}
          >
            <span>Active in the subject library</span>
            <span>{form.active ? 'Active' : 'Inactive'}</span>
          </button>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">Classes that offer this subject <span className="font-normal text-muted">({pickedClassIds.size} selected)</span></p>
              {(classes.data ?? []).length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setPickedClassIds(
                      pickedClassIds.size === (classes.data ?? []).length
                        ? new Set()
                        : new Set((classes.data ?? []).map((cls) => cls.id)),
                    )
                  }
                  className="text-xs font-bold text-brand-700 hover:text-brand-500"
                >
                  {pickedClassIds.size === (classes.data ?? []).length ? 'Clear all' : 'Select all classes'}
                </button>
              )}
            </div>
            <input
              value={classSearch}
              onChange={(e) => setClassSearch(e.target.value)}
              placeholder="Find a class…"
              aria-label="Search classes"
              className="mt-2 min-h-10 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
            />
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded border border-line p-2">
              {filteredClasses.map((cls) => (
                <label key={cls.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-2 text-sm hover:bg-brand-50">
                  <input
                    type="checkbox"
                    checked={pickedClassIds.has(cls.id)}
                    onChange={() => toggleClass(cls.id)}
                    className="h-4 w-4 rounded accent-brand-700"
                  />
                  <span className="font-semibold">{cls.name}</span>
                </label>
              ))}
              {filteredClasses.length === 0 && (
                <p className="px-2 py-3 text-xs text-muted">
                  {(classes.data ?? []).length === 0 ? 'No classes yet — create classes from Exam & Test → Classes.' : 'No classes match this search.'}
                </p>
              )}
            </div>
            <p className="mt-1 text-xs text-muted">Changing class links never unlinks this subject from exams.</p>
          </div>

          {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">Cancel</button>
            <button type="submit" disabled={busy} className="min-h-11 flex-1 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              {busy ? 'Saving…' : editing ? 'Save Changes' : 'Create Subject'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
