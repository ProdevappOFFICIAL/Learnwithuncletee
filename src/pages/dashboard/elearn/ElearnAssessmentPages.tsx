import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Check, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ElearnIcon, subjectIconKey } from '@/elearning/icons';
import {
  btnDanger,
  btnGhost,
  btnPrimary,
  ClassChecks,
  ErrorBanner,
  Field,
  FilterTabs,
  inputCls,
  LoadingBlock,
  PageHeader,
  SearchField,
  SlideOver,
  StatusPill,
  textareaCls,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';

// ─── Questions (Question Bank + Past Questions) ────────────────────────────────

const EXAM_BODIES_ALL = ['', 'JAMB', 'WAEC', 'NECO', 'BECE', 'SCHOOL'] as const;
const EXAM_BODIES_PAST = ['', 'JAMB', 'WAEC', 'NECO', 'BECE'] as const;

interface QuestionForm {
  kind: 'PRACTICE' | 'PAST';
  subjectSlug: string;
  classSlugs: string[];
  topic: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  examBody: string;
  examYear: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

const emptyQuestion = (kind: 'PRACTICE' | 'PAST', subjectSlug = ''): QuestionForm => ({
  kind,
  subjectSlug,
  classSlugs: [],
  topic: '',
  question: '',
  options: ['', '', '', ''],
  answerIndex: 0,
  explanation: '',
  difficulty: 'Medium',
  examBody: kind === 'PAST' ? 'WAEC' : '',
  examYear: kind === 'PAST' ? String(new Date().getFullYear() - 1) : '',
  status: 'PUBLISHED',
});

export const ElearnQuestionsPage = ({ mode = 'bank' }: { mode?: 'bank' | 'past' }) => {
  const isPastPage = mode === 'past';
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/questions');
  const { data: subjects } = useElearnStaffList<any>('/subjects');
  const { data: classes } = useElearnStaffList<any>('/classes');
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState<'ALL' | 'PRACTICE' | 'PAST'>(isPastPage ? 'PAST' : 'ALL');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<QuestionForm>(emptyQuestion(isPastPage ? 'PAST' : 'PRACTICE'));
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((item) => {
      const effectiveKind = isPastPage ? 'PAST' : kindFilter;
      if (effectiveKind !== 'ALL' && item.kind !== effectiveKind) return false;
      if (subjectFilter !== 'all' && item.subjectSlug !== subjectFilter) return false;
      if (q && !`${item.question} ${item.topic} ${item.examBody ?? ''} ${item.examYear ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data, query, subjectFilter, kindFilter, isPastPage]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyQuestion(isPastPage ? 'PAST' : 'PRACTICE', subjects[0]?.slug ?? ''));
    setFormError(null);
    setOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      kind: isPastPage ? 'PAST' : item.kind === 'PAST' ? 'PAST' : 'PRACTICE',
      subjectSlug: item.subjectSlug ?? '',
      classSlugs: item.classSlugs ?? [],
      topic: item.topic ?? '',
      question: item.question ?? '',
      options: [...(item.options ?? []), '', '', '', ''].slice(0, Math.max(2, item.options?.length ?? 4)),
      answerIndex: Number(item.answer) || 0,
      explanation: item.explanation ?? '',
      difficulty: (item.difficulty as QuestionForm['difficulty']) || 'Medium',
      examBody: item.examBody ?? '',
      examYear: item.examYear ? String(item.examYear) : '',
      status: item.status ?? 'PUBLISHED',
    });
    setFormError(null);
    setOpen(true);
  };

  const setOption = (index: number, value: string) => {
    setForm((prev) => {
      const options = [...prev.options];
      options[index] = value;
      return { ...prev, options };
    });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const trimmedOptions = form.options.map((option) => option.trim());
    if (!form.subjectSlug) return setFormError('Choose a subject.');
    if (form.question.trim().length < 2) return setFormError('Write the question text.');
    if (trimmedOptions.some((option) => !option)) return setFormError('Fill in every option (or remove extras).');
    if (form.answerIndex < 0 || form.answerIndex >= trimmedOptions.length) return setFormError('Mark the correct option.');
    if (form.kind === 'PAST' && (!form.examBody || form.examBody === 'SCHOOL' || !form.examYear)) {
      return setFormError('Past questions need an exam body (JAMB/WAEC/NECO/BECE) and exam year.');
    }
    setSaving(true);
    try {
      const payload = {
        kind: isPastPage ? 'PAST' : form.kind,
        subjectSlug: form.subjectSlug,
        classSlugs: form.classSlugs,
        topic: form.topic,
        question: form.question,
        options: trimmedOptions,
        answerIndex: form.answerIndex,
        explanation: form.explanation,
        difficulty: form.difficulty,
        examBody: form.examBody || null,
        examYear: form.examYear ? Number(form.examYear) : null,
        status: form.status,
      };
      if (editing) await elearnApi.patch('staff', `/questions/${editing.id}`, payload);
      else await elearnApi.post('staff', '/questions', payload);
      setOpen(false);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save question.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: any) => {
    if (!window.confirm('Delete this question? It will be removed from any practice set that uses it.')) return;
    setBusyId(item.id);
    try {
      await elearnApi.del('staff', `/questions/${item.id}`);
      await reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete question.');
    } finally {
      setBusyId(null);
    }
  };

  const bodyChoices = isPastPage || form.kind === 'PAST' ? EXAM_BODIES_PAST : EXAM_BODIES_ALL;

  return (
    <div>
      <PageHeader
        title={isPastPage ? 'Past Questions' : 'Question Bank'}
        description={
          isPastPage
            ? 'WAEC, NECO, JAMB and BECE past questions with answers and explanations. They appear on /elearning/past-questions.'
            : 'Every question used for CBT practice sets and past papers. Correct answers and explanations never reach students before submission.'
        }
        action={
          <button type="button" onClick={openCreate} className={btnPrimary}>
            <Plus size={14} aria-hidden="true" /> {isPastPage ? 'Add past question' : 'Add question'}
          </button>
        }
      />
      <ErrorBanner message={error} />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <SearchField value={query} onChange={setQuery} placeholder="Search questions or topics…" className="sm:max-w-xs sm:flex-1" />
          <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="min-h-10 rounded border border-line bg-white px-4 text-xs font-bold text-ink outline-none focus:border-brand-500">
            <option value="all">All subjects</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.slug}>{subject.name}</option>)}
          </select>
        </div>
        {!isPastPage && (
          <FilterTabs
            label="Filter by question type"
            value={kindFilter}
            onChange={setKindFilter}
            options={[
              { value: 'ALL', label: 'All' },
              { value: 'PRACTICE', label: `Practice (${data.filter((q) => q.kind === 'PRACTICE').length})` },
              { value: 'PAST', label: `Past (${data.filter((q) => q.kind === 'PAST').length})` },
            ]}
          />
        )}
      </div>

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          No questions match your filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <article key={item.id} className="rounded border border-line bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${item.kind === 'PAST' ? 'bg-amber-100 text-amber-800' : 'bg-brand-100 text-brand-800'}`}>
                  {item.kind === 'PAST' ? `${item.examBody ?? 'Past'} ${item.examYear ?? ''}` : 'Practice'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
                  <ElearnIcon name={subjectIconKey(item.subjectSlug, item.subjectIcon)} size={13} />
                  {item.subjectName} · {item.topic || 'General'}
                </span>
                <span className="ml-auto flex items-center gap-2">
                  <StatusPill status={item.status} />
                  <span className="text-[10px] font-bold text-muted">{item.difficulty}</span>
                </span>
              </div>
              <p className="mt-2 text-sm font-bold leading-relaxed text-ink">{item.question}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(item.options ?? []).map((option: string, index: number) => (
                  <span
                    key={index}
                    className={`rounded border px-2 py-1 text-[11px] ${
                      index === item.answer
                        ? 'border-brand-300 bg-brand-50 font-bold text-brand-900'
                        : 'border-line bg-cream text-muted'
                    }`}
                  >
                    <span className="font-extrabold">{String.fromCharCode(65 + index)}.</span> {option}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <div className="flex flex-wrap gap-1">
                  {(item.classSlugs ?? []).map((slug: string) => (
                    <span key={slug} className="rounded bg-cream px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-muted">{slug}</span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => openEdit(item)} className={btnGhost}><Pencil size={12} aria-hidden="true" /> Edit</button>
                  <button type="button" onClick={() => remove(item)} disabled={busyId === item.id} className={btnDanger}><Trash2 size={12} aria-hidden="true" /> Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit question' : isPastPage ? 'Add past question' : 'Add question'}
        description="Pick the correct answer with the radio button. Explanations are shown to students only after they submit a CBT."
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="question-form" disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add question'}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="question-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Subject">
              <select value={form.subjectSlug} onChange={(e) => setForm({ ...form, subjectSlug: e.target.value })} className={inputCls} required>
                <option value="" disabled>Choose subject</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.slug}>{subject.name}</option>)}
              </select>
            </Field>
            <Field label="Topic"><input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className={inputCls} placeholder="Algebra" /></Field>
          </div>
          <Field label="Classes"><ClassChecks classes={classes} value={form.classSlugs} onChange={(classSlugs) => setForm({ ...form, classSlugs })} /></Field>

          {!isPastPage && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Question type">
                <select
                  value={form.kind}
                  onChange={(e) => {
                    const kind = e.target.value as 'PRACTICE' | 'PAST';
                    setForm((prev) => ({ ...prev, kind, examBody: kind === 'PAST' ? prev.examBody || 'WAEC' : prev.examBody, examYear: kind === 'PAST' ? prev.examYear || String(new Date().getFullYear() - 1) : prev.examYear }));
                  }}
                  className={inputCls}
                >
                  <option value="PRACTICE">Practice</option>
                  <option value="PAST">Past question</option>
                </select>
              </Field>
              <Field label="Difficulty">
                <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as QuestionForm['difficulty'] })} className={inputCls}>
                  <option value="Easy">Easy</option><option value="Medium">Medium</option><option value="Hard">Hard</option>
                </select>
              </Field>
              <Field label="Status">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as QuestionForm['status'] })} className={inputCls}>
                  <option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option><option value="ARCHIVED">Archived</option>
                </select>
              </Field>
            </div>
          )}

          {form.kind === 'PAST' && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Exam body">
                <select value={form.examBody} onChange={(e) => setForm({ ...form, examBody: e.target.value })} className={inputCls} required>
                  <option value="" disabled>Choose exam</option>
                  {bodyChoices.filter(Boolean).map((body) => <option key={body} value={body}>{body === 'SCHOOL' ? 'School' : body}</option>)}
                </select>
              </Field>
              <Field label="Exam year">
                <input type="number" min={1990} max={2100} value={form.examYear} onChange={(e) => setForm({ ...form, examYear: e.target.value })} className={inputCls} required />
              </Field>
              {isPastPage && (
                <Field label="Status">
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as QuestionForm['status'] })} className={inputCls}>
                    <option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option><option value="ARCHIVED">Archived</option>
                  </select>
                </Field>
              )}
            </div>
          )}

          <Field label="Question"><textarea value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} rows={3} className={textareaCls} required /></Field>

          <div>
            <p className="mb-1.5 text-[11px] font-extrabold text-ink">Options <span className="font-semibold text-muted">— select the correct answer</span></p>
            <div className="space-y-2">
              {form.options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, answerIndex: index })}
                    aria-label={`Mark option ${String.fromCharCode(65 + index)} as correct`}
                    aria-pressed={form.answerIndex === index}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border text-xs font-extrabold transition ${
                      form.answerIndex === index
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-line bg-white text-muted hover:border-brand-400'
                    }`}
                  >
                    {String.fromCharCode(65 + index)}
                  </button>
                  <input
                    value={option}
                    onChange={(e) => setOption(index, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + index)}`}
                    className="min-h-10 flex-1 rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500 focus:bg-white"
                  />
                  {form.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => {
                          const options = prev.options.filter((_, i) => i !== index);
                          let answerIndex = prev.answerIndex;
                          if (index === prev.answerIndex) answerIndex = 0;
                          else if (index < prev.answerIndex) answerIndex = prev.answerIndex - 1;
                          return { ...prev, options, answerIndex };
                        });
                      }}
                      aria-label={`Remove option ${String.fromCharCode(65 + index)}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-muted hover:border-rose-300 hover:text-rose-600"
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {form.options.length < 6 && (
              <button type="button" onClick={() => setForm({ ...form, options: [...form.options, ''] })} className="mt-2 inline-flex min-h-8 items-center gap-1 rounded border border-dashed border-brand-300 px-3 text-[11px] font-extrabold text-brand-800 hover:bg-brand-50">
                <Plus size={12} aria-hidden="true" /> Add option
              </button>
            )}
          </div>

          <Field label="Explanation" hint="Shown after submission so students learn from mistakes.">
            <textarea value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} rows={3} className={textareaCls} />
          </Field>
        </form>
      </SlideOver>
    </div>
  );
};

// ─── Practice sets (CBT builder) ───────────────────────────────────────────────

interface PracticeForm {
  title: string;
  body: 'JAMB' | 'WAEC' | 'NECO' | 'BECE' | 'School';
  description: string;
  durationMins: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  passMark: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  questionIds: string[];
}

const emptyPractice: PracticeForm = {
  title: '',
  body: 'School',
  description: '',
  durationMins: 10,
  difficulty: 'Medium',
  passMark: 50,
  status: 'DRAFT',
  questionIds: [],
};

export const ElearnPracticeSetsPage = () => {
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/practice-sets');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<PracticeForm>({ ...emptyPractice });
  const [options, setOptions] = useState<any[]>([]);
  const [editQuestionMeta, setEditQuestionMeta] = useState<Record<string, any>>({});
  const [optionSearch, setOptionSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadOptions = async () => {
    try {
      const res = await elearnApi.get<any[]>('staff', '/practice-sets/question-options');
      setOptions(res.data ?? []);
    } catch {
      /* handled on save/listing */
    }
  };

  useEffect(() => {
    if (open) loadOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const metaById = useMemo(() => {
    const map: Record<string, any> = { ...editQuestionMeta };
    for (const option of options) map[option.id] = option;
    return map;
  }, [options, editQuestionMeta]);

  const visibleOptions = useMemo(() => {
    const q = optionSearch.trim().toLowerCase();
    return options.filter((option) => !q || `${option.question} ${option.topic} ${option.subjectName}`.toLowerCase().includes(q));
  }, [options, optionSearch]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyPractice, questionIds: [] });
    setEditQuestionMeta({});
    setOptionSearch('');
    setFormError(null);
    setOpen(true);
  };

  const openEdit = async (exam: any) => {
    setEditing(exam);
    setFormError(null);
    setOptionSearch('');
    setOpen(true);
    try {
      const res = await elearnApi.get<any>('staff', `/practice-sets/${exam.id}`);
      const detail = res.data;
      setForm({
        title: detail.title ?? '',
        body: detail.body ?? 'School',
        description: detail.description ?? '',
        durationMins: Number(detail.durationMins) || 10,
        difficulty: detail.difficulty ?? 'Medium',
        passMark: Number(detail.passMark) || 50,
        status: detail.status ?? 'DRAFT',
        questionIds: detail.questionIds ?? [],
      });
      const meta: Record<string, any> = {};
      for (const question of detail.questions ?? []) meta[question.id] = question;
      setEditQuestionMeta(meta);
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not load practice set.');
    }
  };

  const toggleQuestion = (id: string) => {
    setForm((prev) => ({
      ...prev,
      questionIds: prev.questionIds.includes(id)
        ? prev.questionIds.filter((item) => item !== id)
        : [...prev.questionIds, id],
    }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.title.trim()) return setFormError('Practice set title is required.');
    if (form.questionIds.length === 0) return setFormError('Choose at least one question.');
    setSaving(true);
    try {
      const payload = {
        ...form,
        durationMins: Number(form.durationMins) || 10,
        passMark: Number(form.passMark) || 50,
      };
      if (editing) await elearnApi.patch('staff', `/practice-sets/${editing.id}`, payload);
      else await elearnApi.post('staff', '/practice-sets', payload);
      setOpen(false);
      await reload();
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not save practice set.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (exam: any) => {
    if (!window.confirm(`Delete “${exam.title}”? Student attempts for this set are removed too.`)) return;
    setBusyId(exam.id);
    try {
      await elearnApi.del('staff', `/practice-sets/${exam.id}`);
      await reload();
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete practice set.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Practice Sets"
        description="Timed CBT sets assembled from the question bank. Students see questions without answers until they submit; grading happens on the Elearn API."
        action={<button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> New practice set</button>}
      />
      <ErrorBanner message={error} />

      {loading ? (
        <LoadingBlock />
      ) : data.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">No practice sets yet. Build your first CBT set.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((exam) => (
            <article key={exam.id} className="flex flex-col rounded border border-line bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-brand-900 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">{exam.body}</span>
                <StatusPill status={exam.status} />
              </div>
              <h3 className="mt-2.5 text-sm font-extrabold leading-snug text-ink">{exam.title}</h3>
              <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{exam.description || 'No description.'}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold text-muted">
                <span className="rounded bg-cream px-2 py-0.5">{exam.questionCount} questions</span>
                <span className="rounded bg-cream px-2 py-0.5">{exam.durationMins} min</span>
                <span className="rounded bg-cream px-2 py-0.5">{exam.difficulty}</span>
                <span className="rounded bg-cream px-2 py-0.5">{exam.attempts} attempts</span>
              </div>
              <div className="mt-3 flex gap-1.5 border-t border-line pt-3">
                <button type="button" onClick={() => openEdit(exam)} className={btnGhost}><Pencil size={12} aria-hidden="true" /> Edit</button>
                <button type="button" onClick={() => remove(exam)} disabled={busyId === exam.id} className={btnDanger}><Trash2 size={12} aria-hidden="true" /> Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit practice set' : 'New practice set'}
        wide
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" form="practice-form" disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create practice set'}</button>
          </>
        }
      >
        <ErrorBanner message={formError} />
        <form id="practice-form" onSubmit={save} className="space-y-4">
          <Field label="Title"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} placeholder="JAMB CBT Mock 2027 — Set 1" required /></Field>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className={textareaCls} /></Field>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Field label="Exam body">
              <select value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value as PracticeForm['body'] })} className={inputCls}>
                {['JAMB', 'WAEC', 'NECO', 'BECE', 'School'].map((body) => <option key={body} value={body}>{body}</option>)}
              </select>
            </Field>
            <Field label="Minutes"><input type="number" min={1} value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Difficulty">
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as PracticeForm['difficulty'] })} className={inputCls}>
                <option value="Easy">Easy</option><option value="Medium">Medium</option><option value="Hard">Hard</option>
              </select>
            </Field>
            <Field label="Pass mark %"><input type="number" min={0} max={100} value={form.passMark} onChange={(e) => setForm({ ...form, passMark: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PracticeForm['status'] })} className={inputCls}>
                <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
              </select>
            </Field>
          </div>

          <div className="rounded border border-line bg-cream p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold text-ink">Questions ({form.questionIds.length} selected)</p>
              {form.questionIds.length > 0 && (
                <button type="button" onClick={() => setForm({ ...form, questionIds: [] })} className="text-[10px] font-extrabold text-rose-600 hover:underline">Clear all</button>
              )}
            </div>
            {form.questionIds.length > 0 && (
              <ol className="mt-2 space-y-1 rounded border border-brand-100 bg-white p-2">
                {form.questionIds.map((id, index) => (
                  <li key={id} className="flex items-start gap-2 text-[11px] text-ink">
                    <span className="font-extrabold text-brand-700">{index + 1}.</span>
                    <span className="min-w-0 flex-1 line-clamp-1">{metaById[id]?.question ?? 'Question'}</span>
                    <button type="button" onClick={() => toggleQuestion(id)} aria-label="Remove question" className="text-muted hover:text-rose-600"><X size={12} aria-hidden="true" /></button>
                  </li>
                ))}
              </ol>
            )}
            <SearchField value={optionSearch} onChange={setOptionSearch} placeholder="Find questions by text, topic or subject…" className="mt-3" />
            <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {visibleOptions.length === 0 && (
                <p className="rounded border border-dashed border-line bg-white px-3 py-4 text-center text-[11px] text-muted">No questions found. Add questions in the Question Bank first.</p>
              )}
              {visibleOptions.map((option) => {
                const selected = form.questionIds.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => toggleQuestion(option.id)}
                    aria-pressed={selected}
                    className={`flex w-full items-start gap-2.5 rounded border px-3 py-2 text-left text-xs transition ${
                      selected ? 'border-brand-400 bg-brand-50' : 'border-line bg-white hover:border-brand-300'
                    }`}
                  >
                    <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-transparent'}`}>
                      <Check size={11} strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
                        {option.subjectName} · {option.topic || 'General'} {option.examBody ? `· ${option.examBody} ${option.examYear ?? ''}` : ''}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs font-semibold text-ink">{option.question}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </SlideOver>
    </div>
  );
};

// ─── Attempts & results ────────────────────────────────────────────────────────

export const ElearnAttemptsPage = () => {
  const { data, loading, error, reload } = useElearnStaffList<any>('/attempts');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((attempt) => !q || `${attempt.studentName} ${attempt.studentEmail} ${attempt.examTitle} ${attempt.examBody}`.toLowerCase().includes(q));
  }, [data, query]);

  return (
    <div>
      <PageHeader
        title="Attempts & Results"
        description="Every saved CBT attempt, graded on the Elearn API. Scores, XP and time are written server-side."
        action={
          <button type="button" onClick={reload} className={btnGhost} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
          </button>
        }
      />
      <ErrorBanner message={error} />
      <SearchField value={query} onChange={setQuery} placeholder="Search by student, email or exam…" className="mb-4 max-w-md" />

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          <BarChart3 size={22} className="mx-auto mb-2 text-muted/60" aria-hidden="true" />
          No CBT attempts yet. When students submit a practice set, their results appear here.
        </div>
      ) : (
        <div className="overflow-hidden rounded border border-line bg-white">
          <div className="hidden grid-cols-[1.4fr_1.4fr_auto_auto_auto] gap-3 border-b border-line bg-cream px-4 py-2.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-muted md:grid">
            <span>Student</span><span>CBT set</span><span>Score</span><span>Time</span><span>Date</span>
          </div>
          <ul className="divide-y divide-line">
            {filtered.map((attempt) => (
              <li key={attempt.id} className="grid gap-2 px-4 py-3 md:grid-cols-[1.4fr_1.4fr_auto_auto_auto] md:items-center md:gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-ink">{attempt.studentName}</p>
                  <p className="truncate text-[10px] text-muted">{attempt.studentEmail || 'Guest'}{attempt.className ? ` · ${attempt.className}` : ''}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{attempt.examTitle}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-brand-700">{attempt.examBody === 'SCHOOL' ? 'School' : attempt.examBody}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded px-2.5 py-0.5 text-[10px] font-extrabold ${attempt.percent >= 70 ? 'bg-brand-100 text-brand-800' : attempt.percent >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                    {attempt.percent}%
                  </span>
                  <span className="text-[10px] font-semibold text-muted">{attempt.score}/{attempt.total}</span>
                </div>
                <span className="text-[10px] font-semibold text-muted">{Math.floor(attempt.timeSpentSec / 60)}m {attempt.timeSpentSec % 60}s</span>
                <span className="text-[10px] font-semibold text-muted">{attempt.date}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
