import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ElearnIcon, contentIconKey, subjectIconKey } from '@/elearning/icons';
import {
  btnGhost,
  btnPrimary,
  ClassChecks,
  ErrorBanner,
  Field,
  FilterTabs,
  IconSelect,
  inputCls,
  LoadingBlock,
  PageHeader,
  SearchField,
  SlideOver,
  splitLines,
  splitParagraphsInput,
  StatusPill,
  textareaCls,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Drafts' },
];

const DEFAULT_GRADIENT = 'from-brand-500 to-teal-700';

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

const useDeleteHandler = (pathBase: string, reload: () => void, setError: (v: string | null) => void) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const remove = async (id: string, label: string) => {
    if (!window.confirm(`Delete “${label}”? This cannot be undone.`)) return;
    setBusyId(id);
    try {
      await elearnApi.del('staff', `${pathBase}/${id}`);
      reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete.');
    } finally {
      setBusyId(null);
    }
  };
  return { remove, busyId };
};

// ─── Subjects ──────────────────────────────────────────────────────────────────

const emptySubject = {
  name: '',
  slug: '',
  icon: 'book-open',
  gradient: DEFAULT_GRADIENT,
  description: '',
  order: 0,
  status: 'PUBLISHED',
  classSlugs: [] as string[],
};

export const ElearnSubjectsPage = () => {
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/subjects');
  const { data: classes } = useElearnStaffList<any>('/classes');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptySubject });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { remove, busyId } = useDeleteHandler('/subjects', reload, setError);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((s) => !q || `${s.name} ${s.slug} ${s.description}`.toLowerCase().includes(q));
  }, [data, query]);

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
      classSlugs: subject.classSlugs ?? [],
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
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save subject.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Subjects"
        description="Subjects group lessons, videos, questions and Q&A. Link each subject to the classes that study it."
        action={
          <button type="button" onClick={openCreate} className={btnPrimary}>
            <Plus size={14} aria-hidden="true" /> Add subject
          </button>
        }
      />
      <ErrorBanner message={error} />
      <SearchField value={query} onChange={setQuery} placeholder="Search subjects…" className="mb-4 max-w-sm" />

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No subjects match your search.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((subject) => (
            <article key={subject.id} className="flex flex-col rounded border border-line bg-white p-4">
              <div className="flex items-start gap-3">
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
              <div className="mt-3 flex flex-wrap gap-1">
                {(subject.classSlugs ?? []).map((slug: string) => (
                  <span key={slug} className="rounded bg-cream px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-muted">
                    {slug}
                  </span>
                ))}
              </div>
              <div className="mt-3 border-t border-line pt-3">
                <RowActions onEdit={() => openEdit(subject)} onDelete={() => remove(subject.id, subject.name)} busy={busyId === subject.id} />
              </div>
            </article>
          ))}
        </div>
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
          <Field label="Gradient classes"><input value={form.gradient} onChange={(e) => setForm({ ...form, gradient: e.target.value })} className={inputCls} placeholder="from-brand-500 to-teal-700" /></Field>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className={textareaCls} /></Field>
          <Field label="Classes"><ClassChecks classes={classes} value={form.classSlugs} onChange={(classSlugs) => setForm({ ...form, classSlugs })} /></Field>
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
  classSlugs: [] as string[],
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
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/lessons');
  const { data: subjects } = useElearnStaffList<any>('/subjects');
  const { data: classes } = useElearnStaffList<any>('/classes');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptyLesson });
  const [saving, setSaving] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { remove, busyId } = useDeleteHandler('/lessons', reload, setError);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((lesson) => {
      if (statusFilter !== 'ALL' && lesson.status !== statusFilter) return false;
      return !q || `${lesson.title} ${lesson.summary} ${lesson.subjectName}`.toLowerCase().includes(q);
    });
  }, [data, query, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyLesson, subjectSlug: subjects[0]?.slug ?? '', content: '' });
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
        classSlugs: detail.classSlugs ?? [],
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
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save lesson.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Lessons"
        description="Study notes shown on the public Elearning site. Write paragraphs separated by a blank line; objectives and key points go one per line."
        action={<button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> Add lesson</button>}
      />
      <ErrorBanner message={error} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField value={query} onChange={setQuery} placeholder="Search lessons…" className="sm:max-w-sm sm:flex-1" />
        <FilterTabs options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} label="Filter lessons by status" />
      </div>

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">No lessons found.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((lesson) => (
            <article key={lesson.id} className="flex flex-col rounded border border-line bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
                    <ElearnIcon name={subjectIconKey(lesson.subjectSlug, lesson.subjectIcon)} size={13} />
                    {lesson.subjectName}
                  </p>
                  <h3 className="mt-1 text-sm font-extrabold leading-snug text-ink">{lesson.title}</h3>
                </div>
                <StatusPill status={lesson.status} />
              </div>
              <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{lesson.summary || 'No summary.'}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-muted">
                <span className="rounded bg-cream px-2 py-0.5">{lesson.durationMins} min</span>
                {(lesson.classSlugs ?? []).map((slug: string) => (
                  <span key={slug} className="rounded bg-cream px-2 py-0.5 uppercase">{slug}</span>
                ))}
                <span className="ml-auto">/{lesson.slug}</span>
              </div>
              <div className="mt-3 border-t border-line pt-3">
                <RowActions onEdit={() => openEdit(lesson)} onDelete={() => remove(lesson.id, lesson.title)} busy={busyId === lesson.id} />
              </div>
            </article>
          ))}
        </div>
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
          <LoadingBlock label="Loading lesson…" />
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
                  {subjects.map((subject) => <option key={subject.id} value={subject.slug}>{subject.name}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Unit"><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={inputCls} placeholder="Unit 1 · Algebra" /></Field>
                <Field label="Duration (min)"><input type="number" min={1} value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })} className={inputCls} /></Field>
              </div>
            </div>
            <Field label="Classes"><ClassChecks classes={classes} value={form.classSlugs} onChange={(classSlugs) => setForm({ ...form, classSlugs })} /></Field>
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
  classSlugs: [] as string[],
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
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/videos');
  const { data: subjects } = useElearnStaffList<any>('/subjects');
  const { data: classes } = useElearnStaffList<any>('/classes');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptyVideo });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { remove, busyId } = useDeleteHandler('/videos', reload, setError);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((video) => !q || `${video.title} ${video.subjectName}`.toLowerCase().includes(q));
  }, [data, query]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyVideo, subjectSlug: subjects[0]?.slug ?? '' });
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
        classSlugs: detail.classSlugs ?? [],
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
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save video lesson.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Video Lessons"
        description="Manage video lessons, descriptions and chapters. Add a video URL when the media is ready."
        action={<button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> Add video</button>}
      />
      <ErrorBanner message={error} />
      <SearchField value={query} onChange={setQuery} placeholder="Search video lessons…" className="mb-4 max-w-sm" />

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">No video lessons yet.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((video) => (
            <article key={video.id} className="flex flex-col overflow-hidden rounded border border-line bg-white">
              <div className={`flex h-28 items-center justify-center bg-gradient-to-br ${video.gradient}`}>
                <ElearnIcon name={contentIconKey(video.icon, 'video')} size={34} strokeWidth={1.6} className="text-white" />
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
                  <RowActions onEdit={() => openEdit(video)} onDelete={() => remove(video.id, video.title)} busy={busyId === video.id} />
                </div>
              </div>
            </article>
          ))}
        </div>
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
                {subjects.map((subject) => <option key={subject.id} value={subject.slug}>{subject.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Duration (min)"><input type="number" min={1} value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })} className={inputCls} /></Field>
              <Field label="Order"><input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={inputCls} /></Field>
            </div>
          </div>
          <Field label="Classes"><ClassChecks classes={classes} value={form.classSlugs} onChange={(classSlugs) => setForm({ ...form, classSlugs })} /></Field>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className={textareaCls} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Icon"><IconSelect value={form.icon} onChange={(icon) => setForm({ ...form, icon })} /></Field>
            <Field label="Video URL (optional)"><input value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} className={inputCls} placeholder="https://…" /></Field>
          </div>
          <Field label="Gradient classes"><input value={form.gradient} onChange={(e) => setForm({ ...form, gradient: e.target.value })} className={inputCls} /></Field>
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

const emptyArticle = {
  title: '',
  slug: '',
  excerpt: '',
  category: 'Study Skills',
  icon: 'newspaper',
  gradient: 'from-brand-600 to-teal-800',
  readMins: 3,
  status: 'DRAFT',
  body: '',
};

export const ElearnNewsPage = () => {
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/news');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...emptyArticle });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { remove, busyId } = useDeleteHandler('/news', reload, setError);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((article) => !q || `${article.title} ${article.category}`.toLowerCase().includes(q));
  }, [data, query]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyArticle });
    setFormError(null);
    setOpen(true);
  };
  const openEdit = async (article: any) => {
    setEditing(article);
    setFormError(null);
    setOpen(true);
    try {
      const res = await elearnApi.get<any>('staff', `/news/${article.id}`);
      const detail = res.data;
      setForm({
        title: detail.title ?? '',
        slug: detail.slug ?? '',
        excerpt: detail.excerpt ?? '',
        category: detail.category ?? 'Study Skills',
        icon: contentIconKey(detail.icon, 'newspaper'),
        gradient: detail.gradient ?? 'from-brand-600 to-teal-800',
        readMins: Number(detail.readMins) || 3,
        status: detail.status ?? 'DRAFT',
        body: (detail.body ?? []).join('\n\n'),
      });
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not load article.');
    }
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.title.trim()) {
      setFormError('Title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, readMins: Number(form.readMins) || 3, body: splitParagraphsInput(form.body) };
      if (editing) await elearnApi.patch('staff', `/news/${editing.id}`, payload);
      else await elearnApi.post('staff', '/news', payload);
      setOpen(false);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save article.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="News & Study Tips"
        description="Publish exam guides, study tips and Elearn announcements. Published articles appear on /elearning/news."
        action={<button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> Add article</button>}
      />
      <ErrorBanner message={error} />
      <SearchField value={query} onChange={setQuery} placeholder="Search articles…" className="mb-4 max-w-sm" />

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">No articles yet.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((article) => (
            <article key={article.id} className="flex flex-col overflow-hidden rounded border border-line bg-white">
              <div className={`flex h-20 items-center justify-center bg-gradient-to-br ${article.gradient}`}>
                <ElearnIcon name={contentIconKey(article.icon, 'newspaper')} size={28} strokeWidth={1.6} className="text-white" />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-brand-700">{article.category}</p>
                  <StatusPill status={article.status} />
                </div>
                <h3 className="mt-1 text-sm font-extrabold leading-snug text-ink">{article.title}</h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{article.excerpt || 'No excerpt.'}</p>
                <p className="mt-2 text-[10px] font-semibold text-muted">{article.date} · {article.readMins} min read · /{article.slug}</p>
                <div className="mt-3 border-t border-line pt-3">
                  <RowActions onEdit={() => openEdit(article)} onDelete={() => remove(article.id, article.title)} busy={busyId === article.id} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit article' : 'Add article'}
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="news-form" disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create article'}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="news-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
            <Field label="Title"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} required /></Field>
            <Field label="Slug (optional)"><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="auto from title" /></Field>
          </div>
          <Field label="Excerpt"><textarea value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} rows={2} className={textareaCls} /></Field>
          <Field label="Body" hint="Separate paragraphs with a blank line."><textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} rows={10} className={textareaCls} required /></Field>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Category"><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls} /></Field>
            <Field label="Icon"><IconSelect value={form.icon} onChange={(icon) => setForm({ ...form, icon })} /></Field>
            <Field label="Read mins"><input type="number" min={1} value={form.readMins} onChange={(e) => setForm({ ...form, readMins: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
              </select>
            </Field>
          </div>
          <Field label="Gradient classes"><input value={form.gradient} onChange={(e) => setForm({ ...form, gradient: e.target.value })} className={inputCls} /></Field>
        </form>
      </SlideOver>
    </div>
  );
};
