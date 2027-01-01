import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ElearnLink as Link, useElearnNavigate as useNavigate } from '@/elearning/host';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Loader2,
  Minus,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import { useElearnLearner } from '../auth/ElearnAuthContext';
import { ElearnIcon, subjectIconKey } from '../icons';
import type {
  CbtSessionInProgress,
  CbtSessionStart,
  ElearningSubject,
  ExamType,
  PracticeResult,
} from '../types';
import { EmptyState, PageIntro, Pill, SectionTitle } from '../components/ElearningBits';
import { RichText } from '../components/RichText';
import { CorrectAnswerSummary, SharedContentPanel } from '../components/QuestionDisplay';
import { QuestionAnswerInput } from '../components/QuestionAnswerInput';
import {
  formatLabel,
  getQuestionFormat,
  isAnsweredValue,
  isCorrectOption,
  isQuestionCorrect,
} from '../questionUtils';
import {
  createCbtSession,
  getCbtResult,
  getCbtSession,
  readCbtResultLocal,
  readCbtToken,
  saveCbtSession,
  submitCbtSession,
} from '../cbtApi';
import {
  clearCbtDraft,
  draftScope,
  readCbtDraft,
  writeCbtDraft,
  type CbtDraft,
  type CbtDraftSubject,
} from '../cbtDraft';

const DEFAULT_COUNT = 10;
const MAX_COUNT = 200;

const formatMins = (mins: number) => {
  const total = Math.max(0, Math.round(Number(mins) || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
};

const formatClock = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

const ErrorNote = ({ message }: { message: string | null }) => {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
    >
      <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" /> {message}
    </p>
  );
};

const SubjectPickerList = ({
  subjects,
  selected,
  onToggle,
  disabledSlug,
  limitReached,
}: {
  subjects: ElearningSubject[];
  selected: Record<string, CbtDraftSubject>;
  onToggle: (subject: ElearningSubject) => void;
  disabledSlug?: string;
  limitReached?: boolean;
}) => {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subjects.filter((subject) => !q || `${subject.name} ${subject.description}`.toLowerCase().includes(q));
  }, [subjects, query]);
  return (
    <div>
      <label className="relative mb-3 block">
        <Search
          size={15}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search subjects…"
          aria-label="Search subjects"
          className="min-h-10 w-full rounded border border-line bg-white pl-10 pr-3 text-sm outline-none transition focus:border-brand-500"
        />
      </label>
      {filtered.length === 0 ? (
        <p className="rounded border border-dashed border-line bg-white px-4 py-8 text-center text-xs font-semibold text-muted">
          No subjects match your search.
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {filtered.map((subject) => {
            const isSelected = Boolean(selected[subject.slug]);
            const mandatory = disabledSlug === subject.slug;
            const blocked = !isSelected && Boolean(limitReached) && !mandatory;
            return (
              <button
                key={subject.slug}
                type="button"
                onClick={() => onToggle(subject)}
                disabled={mandatory || blocked}
                aria-pressed={isSelected}
                className={`flex items-start gap-3 rounded border p-3 text-left transition ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50/70'
                    : 'border-line bg-white hover:border-brand-400'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    isSelected ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-transparent'
                  }`}
                >
                  <Check size={12} strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                  <ElearnIcon name={subjectIconKey(subject.slug, subject.icon)} size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-extrabold text-ink">{subject.name}</span>
                    {mandatory && (
                      <span className="rounded bg-brand-900 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                        Compulsory
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-muted">
                    {subject.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const CountStepper = ({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) => (
  <div className="inline-flex items-center rounded border border-line bg-white">
    <button
      type="button"
      onClick={() => onChange(Math.max(1, value - 1))}
      aria-label="Reduce questions"
      className="flex h-8 w-8 items-center justify-center text-brand-800 hover:bg-brand-50"
    >
      <Minus size={13} aria-hidden="true" />
    </button>
    <input
      type="number"
      min={1}
      max={MAX_COUNT}
      value={value}
      onChange={(event) => {
        const next = Math.max(1, Math.min(MAX_COUNT, Math.round(Number(event.target.value) || 1)));
        onChange(next);
      }}
      aria-label="Number of questions"
      className="h-8 w-12 border-x border-line bg-white text-center text-xs font-extrabold text-ink outline-none"
    />
    <button
      type="button"
      onClick={() => onChange(Math.min(MAX_COUNT, value + 1))}
      aria-label="Increase questions"
      className="flex h-8 w-8 items-center justify-center text-brand-800 hover:bg-brand-50"
    >
      <Plus size={13} aria-hidden="true" />
    </button>
  </div>
);

// ─── Custom CBT: step 1 (subjects + counts) ───────────────────────────────────

export const CbtSubjectSelectPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: subjects = [], isPending, isError, refetch } = useElearnPublic<ElearningSubject[]>(
    elearnKeys.subjects,
    '/subjects',
  );
  const existing = useMemo(() => readCbtDraft('custom'), []);
  const [selected, setSelected] = useState<Record<string, CbtDraftSubject>>(() => {
    const map: Record<string, CbtDraftSubject> = {};
    for (const item of existing?.subjects ?? []) map[item.subjectSlug] = item;
    return map;
  });
  const prefilled = useRef(false);

  useEffect(() => {
    if (prefilled.current || subjects.length === 0) return;
    prefilled.current = true;
    const fromQuery = searchParams.get('subject');
    if (fromQuery) {
      const subject = subjects.find((item) => item.slug === fromQuery);
      if (subject) {
        setSelected((prev) =>
          prev[subject.slug]
            ? prev
            : {
                ...prev,
                [subject.slug]: {
                  subjectSlug: subject.slug,
                  subjectName: subject.name,
                  subjectIcon: subject.icon ?? null,
                  count: DEFAULT_COUNT,
                },
              },
        );
      }
    }
  }, [subjects, searchParams]);

  const selectedList = Object.values(selected);

  const toggle = (subject: ElearningSubject) => {
    setSelected((prev) => {
      if (prev[subject.slug]) {
        const next = { ...prev };
        delete next[subject.slug];
        return next;
      }
      return {
        ...prev,
        [subject.slug]: {
          subjectSlug: subject.slug,
          subjectName: subject.name,
          subjectIcon: subject.icon ?? null,
          count: DEFAULT_COUNT,
        },
      };
    });
  };

  const setCount = (slug: string, count: number) => {
    setSelected((prev) => (prev[slug] ? { ...prev, [slug]: { ...prev[slug], count } } : prev));
  };

  const remove = (slug: string) => {
    setSelected((prev) => {
      const next = { ...prev };
      delete next[slug];
      return next;
    });
  };

  const proceed = () => {
    if (selectedList.length === 0) return;
    const draft: CbtDraft = {
      mode: 'CUSTOM',
      examTypeSlug: existing?.examTypeSlug ?? '',
      subjects: selectedList,
      durationMins: existing?.durationMins ?? 30,
      examSchoolId: existing?.examSchoolId,
      years: (existing?.years ?? []).map(String),
      yearStrategy: existing?.yearStrategy ?? 'RANDOM',
      maxPerYear: existing?.maxPerYear ?? '',
      difficulty: existing?.difficulty ?? '',
      topic: existing?.topic ?? '',
    };
    writeCbtDraft('custom', draft);
    navigate('/elearning/cbt/custom/configure');
  };

  return (
    <div>
      <PageIntro
        eyebrow="CBT Simulator"
        title="Set up your custom CBT"
        description="Choose one or more subjects, then set how many questions you want from each subject. You will pick the exam type, time and year filters on the next page."
      />
      {isPending ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-96 animate-pulse rounded border border-line bg-white" />
          <div className="h-72 animate-pulse rounded border border-line bg-white" />
        </div>
      ) : isError ? (
        <EmptyState icon="wifi-off" title="Could not load subjects" message="Check your connection and try again.">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
          >
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <section className="border border-line bg-cream/40 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-ink">Select subjects</h2>
              <span className="text-[11px] font-bold text-muted">{subjects.length} subjects available</span>
            </div>
            <SubjectPickerList subjects={subjects} selected={selected} onToggle={toggle} />
          </section>

          <aside className="border border-line bg-white p-4 lg:sticky lg:top-28">
            <h2 className="font-display text-lg font-extrabold text-ink">Selected subjects</h2>
            <p className="mt-1 text-xs text-muted">
              Set the number of questions for each selected subject.
            </p>
            {selectedList.length === 0 ? (
              <p className="mt-4 rounded border border-dashed border-line bg-cream/50 px-4 py-6 text-center text-xs font-semibold text-muted">
                Select subjects on the left to begin.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {selectedList.map((item) => (
                  <li key={item.subjectSlug} className="rounded border border-line p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-extrabold text-ink">{item.subjectName}</span>
                        <span className="text-[10px] font-semibold text-muted">Number of questions</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => remove(item.subjectSlug)}
                        aria-label={`Remove ${item.subjectName}`}
                        className="flex h-7 w-7 items-center justify-center rounded border border-line text-muted hover:border-rose-300 hover:text-rose-600"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <CountStepper value={item.count} onChange={(next) => setCount(item.subjectSlug, next)} />
                      <span className="text-[10px] font-bold text-muted">max {MAX_COUNT}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs font-bold text-ink">
              <span>{selectedList.length} subject{selectedList.length === 1 ? '' : 's'}</span>
              <span>{selectedList.reduce((sum, item) => sum + item.count, 0)} questions total</span>
            </div>
            <button
              type="button"
              onClick={proceed}
              disabled={selectedList.length === 0}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded bg-brand-900 px-4 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continue to setup <ArrowRight size={15} aria-hidden="true" />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};

// ─── Shared filter fields for configure pages ──────────────────────────────────

const YearFilter = ({
  examType,
  selectedYears,
  examSchoolId,
  onChange,
}: {
  examType: ExamType | undefined;
  selectedYears: string[];
  examSchoolId?: string;
  onChange: (years: string[]) => void;
}) => {
  const years = (examType?.years ?? []).filter(
    (item) => !examType?.usesExamSchools || !examSchoolId || item.examSchoolId === examSchoolId,
  );
  const toggle = (yearId: string) => {
    onChange(selectedYears.includes(yearId) ? selectedYears.filter((item) => item !== yearId) : [...selectedYears, yearId]);
  };
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold text-ink">Years</span>
        <button
          type="button"
          onClick={() => onChange([])}
          className={`rounded px-2.5 py-1 text-[10px] font-extrabold transition ${
            selectedYears.length === 0 ? 'bg-brand-900 text-white' : 'border border-line bg-white text-brand-800'
          }`}
        >
          All years
        </button>
      </div>
      {years.length === 0 ? (
        <p className="mt-2 text-xs text-muted">No exam years are configured for this exam type yet.</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {years.map((item) => {
            const active = selectedYears.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item.id)}
                aria-pressed={active}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded border px-3 text-xs font-extrabold transition ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-line bg-white text-brand-800 hover:border-brand-400'
                }`}
              >
                {active && <Check size={12} aria-hidden="true" />} {item.label ?? item.year}
                {item.examSchoolName ? <span className="text-[9px] font-bold opacity-70">{item.examSchoolName}</span> : null}
              </button>
            );
          })}
        </div>
      )}
      <p className="mt-1.5 text-[10px] font-semibold text-muted">
        {selectedYears.length === 0
          ? 'Questions will be drawn from all available years for the selected exam type.'
          : `Questions will only be drawn from ${selectedYears
              .map((id) => years.find((item) => item.id === id)?.label ?? years.find((item) => item.id === id)?.year ?? id)
              .join(', ')}.`}
      </p>
    </div>
  );
};

const AdvancedFilters = ({
  draft,
  update,
  examType,
}: {
  draft: CbtDraft;
  update: (patch: Partial<CbtDraft>) => void;
  examType: ExamType | undefined;
}) => (
  <div className="space-y-4">
    {examType?.usesExamSchools && (examType.schools?.length ?? 0) > 0 && (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold text-ink">Exam school</span>
          <button
            type="button"
            onClick={() => update({ examSchoolId: undefined, years: [] })}
            className={`rounded px-2.5 py-1 text-[10px] font-extrabold transition ${
              !draft.examSchoolId ? 'bg-brand-900 text-white' : 'border border-line bg-white text-brand-800'
            }`}
          >
            All schools
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(examType.schools ?? []).map((school) => {
            const active = draft.examSchoolId === school.id;
            return (
              <button
                key={school.id}
                type="button"
                aria-pressed={active}
                onClick={() => update({ examSchoolId: school.id, years: [] })}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded border px-3 text-xs font-extrabold transition ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-line bg-white text-brand-800 hover:border-brand-400'
                }`}
              >
                {active && <Check size={12} aria-hidden="true" />} {school.name}
              </button>
            );
          })}
        </div>
      </div>
    )}
    <YearFilter
      examType={examType}
      selectedYears={draft.years}
      examSchoolId={draft.examSchoolId}
      onChange={(years) => update({ years })}
    />
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-[11px] font-extrabold text-ink">
        Year selection style
        <select
          value={draft.yearStrategy}
          onChange={(event) => update({ yearStrategy: event.target.value as CbtDraft['yearStrategy'] })}
          className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-semibold text-ink outline-none focus:border-brand-500"
        >
          <option value="RANDOM">Mix years randomly</option>
          <option value="BALANCED">Balance questions across years</option>
          <option value="LATEST">Take from newest years first</option>
        </select>
      </label>
      <label className="block text-[11px] font-extrabold text-ink">
        Maximum questions per year <span className="font-semibold text-muted">(optional)</span>
        <input
          type="number"
          min={1}
          max={500}
          value={draft.maxPerYear}
          onChange={(event) => update({ maxPerYear: event.target.value })}
          placeholder="No limit"
          className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500"
        />
      </label>
      <label className="block text-[11px] font-extrabold text-ink">
        Difficulty <span className="font-semibold text-muted">(optional)</span>
        <select
          value={draft.difficulty}
          onChange={(event) => update({ difficulty: event.target.value })}
          className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-semibold text-ink outline-none focus:border-brand-500"
        >
          <option value="">Any difficulty</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>
      </label>
      <label className="block text-[11px] font-extrabold text-ink">
        Topic <span className="font-semibold text-muted">(optional)</span>
        <input
          value={draft.topic}
          onChange={(event) => update({ topic: event.target.value })}
          placeholder="e.g. Algebra"
          className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500"
        />
      </label>
    </div>
  </div>
);

// ─── Custom CBT: step 2 (exam type, time, filters) ────────────────────────────

export const CbtCustomConfigurePage = () => {
  const navigate = useNavigate();
  const { user } = useElearnLearner();
  const [draft, setDraft] = useState<CbtDraft | null>(() => readCbtDraft('custom'));
  const { data: examTypes = [], isPending } = useElearnPublic<ExamType[]>(elearnKeys.examTypes, '/exam-types');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasSubjects = Boolean(draft && draft.subjects.length > 0);
  useEffect(() => {
    if (!hasSubjects && !isPending) {
      navigate('/elearning/cbt', { replace: true });
    }
  }, [hasSubjects, isPending, navigate]);

  useEffect(() => {
    if (!draft || isPending || examTypes.length === 0) return;
    if (!draft.examTypeSlug) {
      const preferred = examTypes.find((type) => type.slug === 'jamb') ?? examTypes[0];
      if (preferred) {
        const next = { ...draft, examTypeSlug: preferred.slug };
        setDraft(next);
        writeCbtDraft('custom', next);
      }
    }
  }, [draft, examTypes, isPending]);

  if (!draft || !hasSubjects) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState icon="graduation-cap" title="Start by choosing subjects" message="Your CBT setup needs at least one subject.">
          <Link to="/elearning/cbt" className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
            Set up custom CBT
          </Link>
        </EmptyState>
      </div>
    );
  }

  const update = (patch: Partial<CbtDraft>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      writeCbtDraft('custom', next);
      return next;
    });
  };
  const examType = examTypes.find((type) => type.slug === draft.examTypeSlug);
  const hours = Math.floor(draft.durationMins / 60);
  const minutes = draft.durationMins % 60;
  const setDuration = (nextHours: number, nextMinutes: number) => {
    const safeHours = Math.max(0, Math.min(10, Math.floor(Number(nextHours) || 0)));
    const safeMinutes = Math.max(0, Math.min(59, Math.floor(Number(nextMinutes) || 0)));
    const total = Math.max(1, safeHours * 60 + safeMinutes);
    update({ durationMins: total });
  };
  const totalQuestions = draft.subjects.reduce((sum, item) => sum + item.count, 0);
  const setCount = (slug: string, count: number) =>
    update({
      subjects: draft.subjects.map((item) =>
        item.subjectSlug === slug ? { ...item, count: Math.max(1, Math.min(MAX_COUNT, count)) } : item,
      ),
    });

  const start = async () => {
    setError(null);
    if (!draft.examTypeSlug) return setError('Choose an exam type.');
    if (!examType) return setError('Selected exam type was not found.');
    if (draft.durationMins < 1) return setError('Set a time greater than zero.');
    if (!user) {
      writeCbtDraft('custom', draft);
      const redirect = `${window.location.pathname}${window.location.search}`;
      navigate(`/elearning/login?redirect=${encodeURIComponent(redirect)}`);
      return;
    }
    setBusy(true);
    try {
      const payload = {
        mode: 'CUSTOM' as const,
        examTypeSlug: draft.examTypeSlug,
        subjects: draft.subjects.map((item) => ({ subjectSlug: item.subjectSlug, count: item.count })),
        durationMins: draft.durationMins,
        examSchoolId: draft.examSchoolId || undefined,
        years: draft.years,
        yearStrategy: draft.yearStrategy,
        maxPerYear: draft.maxPerYear ? Number(draft.maxPerYear) : null,
        difficulty: draft.difficulty || undefined,
        topic: draft.topic.trim() || undefined,
      };
      const session = await createCbtSession(payload);
      clearCbtDraft('custom');
      navigate(`/elearning/cbt/session/${session.id}`);
    } catch (err: any) {
      setError(err?.message ?? 'Could not start CBT. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate('/elearning/cbt')}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900"
      >
        <ArrowLeft size={14} aria-hidden="true" /> Back to subjects
      </button>
      <PageIntro
        eyebrow="CBT Simulator · Setup"
        title="Configure your CBT"
        description="Choose the exam type, set your time and add optional filters. Questions are sampled from published objective questions only."
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
        <div className="space-y-5">
          <section className="space-y-4 border border-line bg-white p-4 sm:p-5">
            <h2 className="font-display text-base font-extrabold text-ink">Exam & time</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[11px] font-extrabold text-ink">
                Exam type
                <select
                  value={draft.examTypeSlug}
                  onChange={(event) => update({ examTypeSlug: event.target.value, years: [], examSchoolId: undefined })}
                  className="mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-semibold text-ink outline-none focus:border-brand-500"
                >
                  {examTypes.length === 0 && <option value={draft.examTypeSlug}>Loading exam types…</option>}
                  {examTypes.map((type) => (
                    <option key={type.slug} value={type.slug}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <span className="block text-[11px] font-extrabold text-ink">Time limit</span>
                <div className="mt-1.5 flex items-center gap-2">
                  <label className="flex flex-1 items-center gap-1.5 rounded border border-line bg-white px-2.5">
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={hours}
                      onChange={(event) => setDuration(Number(event.target.value), minutes)}
                      aria-label="Hours"
                      className="min-h-11 w-full bg-transparent text-sm font-bold text-ink outline-none"
                    />
                    <span className="text-[11px] font-bold text-muted">hrs</span>
                  </label>
                  <label className="flex flex-1 items-center gap-1.5 rounded border border-line bg-white px-2.5">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={minutes}
                      onChange={(event) => setDuration(hours, Number(event.target.value))}
                      aria-label="Minutes"
                      className="min-h-11 w-full bg-transparent text-sm font-bold text-ink outline-none"
                    />
                    <span className="text-[11px] font-bold text-muted">mins</span>
                  </label>
                </div>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              {examType?.description || 'Choose an exam type to filter questions by its exam years.'}
            </p>
          </section>

          <section className="space-y-4 border border-line bg-white p-4 sm:p-5">
            <div>
              <h2 className="font-display text-base font-extrabold text-ink">Advanced filters</h2>
              <p className="mt-1 text-xs text-muted">
                Narrow down questions by years, selection style, difficulty or topic. All filters are optional.
              </p>
            </div>
            <AdvancedFilters draft={draft} update={update} examType={examType} />
          </section>

          <ErrorNote message={error} />
          <div className="flex flex-wrap gap-2">
            <Link
              to="/elearning/cbt"
              className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 text-sm font-bold text-ink hover:border-brand-400"
            >
              Back
            </Link>
            <button
              type="button"
              onClick={start}
              disabled={busy || isPending}
              className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-900 px-6 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              {busy ? 'Preparing questions…' : 'Start CBT'}
            </button>
          </div>
        </div>

        <aside className="space-y-3 border border-line bg-white p-4 lg:sticky lg:top-28">
          <h2 className="font-display text-base font-extrabold text-ink">Your CBT summary</h2>
          <ul className="space-y-2">
            {draft.subjects.map((item) => (
              <li key={item.subjectSlug} className="rounded border border-line bg-cream/40 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-xs font-extrabold text-ink">{item.subjectName}</span>
                  <CountStepper value={item.count} onChange={(next) => setCount(item.subjectSlug, next)} />
                </div>
                <span className="mt-1 block text-[10px] font-semibold text-muted">questions</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1.5 border-t border-line pt-3 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Subjects</dt>
              <dd className="font-extrabold text-ink">{draft.subjects.length}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Total questions</dt>
              <dd className="font-extrabold text-ink">{totalQuestions}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Time limit</dt>
              <dd className="font-extrabold text-ink">{formatMins(draft.durationMins)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Years</dt>
              <dd className="font-extrabold text-ink">
                {draft.years.length
                  ? draft.years
                      .map((id) => examType?.years?.find((item) => item.id === id)?.label ?? id)
                      .join(', ')
                  : 'All years'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Exam type</dt>
              <dd className="font-extrabold text-ink">{examType?.name ?? '—'}</dd>
            </div>
          </dl>
          <p className="rounded border border-brand-200 bg-brand-50/70 px-3 py-2 text-[10px] leading-relaxed text-brand-800">
            Only objective questions are included in CBT sessions. Theory and practical questions are available in Past Questions.
          </p>
        </aside>
      </div>
    </div>
  );
};

// ─── Preset CBT: step 1 (subjects) ────────────────────────────────────────────

export const CbtPresetSubjectsPage = () => {
  const { examTypeSlug } = useParams<{ examTypeSlug: string }>();
  const navigate = useNavigate();
  const { data: examTypes = [], isPending: typesPending } = useElearnPublic<ExamType[]>(
    elearnKeys.examTypes,
    '/exam-types',
  );
  const { data: subjects = [], isPending: subjectsPending, isError, refetch } = useElearnPublic<ElearningSubject[]>(
    elearnKeys.subjects,
    '/subjects',
  );
  const examType = examTypes.find((type) => type.slug === examTypeSlug);
  const config = examType?.simulatorConfig ?? {};
  const requiredCount = Number(config.subjectCount ?? 4);
  const questionsPerSubject = Number(config.questionsPerSubject ?? 40);
  const durationMins = Number(config.durationMins ?? 120);
  const mandatorySlugs = useMemo(
    () => (config.mandatorySubjectSlugs ?? []).filter(Boolean),
    [config.mandatorySubjectSlugs],
  );
  const mandatorySlug = mandatorySlugs[0] ?? '';
  const scope = draftScope('PRESET', examTypeSlug ?? '');
  const existing = useMemo(() => readCbtDraft(scope), [scope]);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    (existing?.subjects ?? []).map((item) => item.subjectSlug),
  );
  const seededMandatory = useRef(false);

  useEffect(() => {
    if (seededMandatory.current || subjects.length === 0) return;
    seededMandatory.current = true;
    setSelectedSlugs((prev) => {
      const next = [...prev];
      for (const slug of mandatorySlugs) {
        if (subjects.some((subject) => subject.slug === slug) && !next.includes(slug)) next.unshift(slug);
      }
      return next.slice(0, Math.max(requiredCount, mandatorySlugs.length));
    });
  }, [subjects, mandatorySlugs, requiredCount]);

  const selectedMap = useMemo(() => {
    const map: Record<string, CbtDraftSubject> = {};
    for (const slug of selectedSlugs) {
      const subject = subjects.find((item) => item.slug === slug);
      if (subject) {
        map[slug] = {
          subjectSlug: subject.slug,
          subjectName: subject.name,
          subjectIcon: subject.icon ?? null,
          count: questionsPerSubject,
        };
      }
    }
    return map;
  }, [selectedSlugs, subjects, questionsPerSubject]);

  if (typesPending) {
    return <div className="h-96 animate-pulse rounded border border-line bg-white" />;
  }
  if (!examType) {
    return (
      <EmptyState icon="compass" title="Simulator not found" message="This exam simulator is not available.">
        <Link to="/elearning/cbt" className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
          Custom CBT Simulator
        </Link>
      </EmptyState>
    );
  }

  const selectedCount = selectedSlugs.length;
  const limitReached = selectedCount >= requiredCount;
  const toggle = (subject: ElearningSubject) => {
    if (mandatorySlugs.includes(subject.slug)) return;
    setSelectedSlugs((prev) => {
      if (prev.includes(subject.slug)) return prev.filter((slug) => slug !== subject.slug);
      if (prev.length >= requiredCount) return prev;
      return [...prev, subject.slug];
    });
  };
  const requiredMet =
    selectedCount === requiredCount && mandatorySlugs.every((slug) => selectedSlugs.includes(slug));

  const proceed = () => {
    if (!requiredMet) return;
    const draft: CbtDraft = {
      mode: 'PRESET',
      examTypeSlug: examType.slug,
      subjects: selectedSlugs
        .map((slug) => selectedMap[slug])
        .filter(Boolean)
        .map((item) => ({ ...item, count: questionsPerSubject })),
      durationMins,
      examSchoolId: existing?.examSchoolId,
      years: (existing?.years ?? []).map(String),
      yearStrategy: existing?.yearStrategy ?? 'RANDOM',
      maxPerYear: existing?.maxPerYear ?? '',
      difficulty: existing?.difficulty ?? '',
      topic: existing?.topic ?? '',
    };
    writeCbtDraft(scope, draft);
    navigate(`/elearning/cbt/${examType.slug}/configure`);
  };

  return (
    <div>
      <Link to="/elearning" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900">
        <ArrowLeft size={14} aria-hidden="true" /> Back to home
      </Link>
      <PageIntro
        eyebrow={`${examType.name} CBT Simulator`}
        title={`Choose your ${examType.name} subjects`}
        description={
          mandatorySlugs.length
            ? `Select exactly ${requiredCount} subjects. ${mandatorySlugs.map((slug) => subjects.find((item) => item.slug === slug)?.name ?? slug).join(', ')} is compulsory.`
            : `Select exactly ${requiredCount} subjects to continue.`
        }
      />

      <div className="mb-4 grid gap-2 border border-brand-200 bg-brand-50/70 p-3 text-xs font-semibold text-brand-900 sm:grid-cols-4">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 size={14} aria-hidden="true" /> Exactly {requiredCount} subjects
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 size={14} aria-hidden="true" /> {questionsPerSubject} questions per subject
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock size={14} aria-hidden="true" /> Fixed time: {formatMins(durationMins)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={14} aria-hidden="true" /> Auto-submit at time-up
        </span>
      </div>

      {subjectsPending ? (
        <div className="h-96 animate-pulse rounded border border-line bg-white" />
      ) : isError ? (
        <EmptyState icon="wifi-off" title="Could not load subjects" message="Check your connection and try again.">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
          >
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <section className="border border-line bg-cream/40 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-ink">Select subjects</h2>
              <span className="text-[11px] font-bold text-muted">
                {selectedCount}/{requiredCount} selected
              </span>
            </div>
            <SubjectPickerList
              subjects={subjects}
              selected={selectedMap}
              onToggle={toggle}
              disabledSlug={mandatorySlug}
              limitReached={limitReached}
            />
          </section>

          <aside className="border border-line bg-white p-4 lg:sticky lg:top-28">
            <h2 className="font-display text-lg font-extrabold text-ink">Your selection</h2>
            <p className="mt-1 text-xs text-muted">
              Questions and time are fixed for the {examType.name} simulator.
            </p>
            <div className="mt-3 flex items-center justify-between rounded bg-brand-900 px-3 py-2 text-xs font-extrabold text-white">
              <span>Selected subjects</span>
              <span>{selectedCount}/{requiredCount}</span>
            </div>
            {selectedCount === 0 ? (
              <p className="mt-3 rounded border border-dashed border-line bg-cream/50 px-4 py-6 text-center text-xs font-semibold text-muted">
                Pick {requiredCount} subjects from the list.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {selectedSlugs.map((slug) => {
                  const subject = subjects.find((item) => item.slug === slug);
                  if (!subject) return null;
                  const mandatory = mandatorySlugs.includes(slug);
                  return (
                    <li key={slug} className="flex items-center justify-between gap-2 rounded border border-line p-2.5">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                          <ElearnIcon name={subjectIconKey(subject.slug, subject.icon)} size={16} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-extrabold text-ink">{subject.name}</span>
                          <span className="block text-[10px] font-semibold text-muted">
                            {questionsPerSubject} questions{mandatory ? ' · compulsory' : ''}
                          </span>
                        </span>
                      </span>
                      {!mandatory && (
                        <button
                          type="button"
                          onClick={() => setSelectedSlugs((prev) => prev.filter((item) => item !== slug))}
                          aria-label={`Remove ${subject.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded border border-line text-muted hover:border-rose-300 hover:text-rose-600"
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs font-bold text-ink">
              <span>Total questions</span>
              <span>{selectedCount * questionsPerSubject}</span>
            </div>
            {!requiredMet && selectedCount > 0 && (
              <p className="mt-2 text-[10px] font-semibold text-amber-700">
                {selectedCount < requiredCount
                  ? `Select ${requiredCount - selectedCount} more subject${requiredCount - selectedCount === 1 ? '' : 's'} to continue.`
                  : 'Your selection is not valid yet.'}
              </p>
            )}
            <button
              type="button"
              onClick={proceed}
              disabled={!requiredMet}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded bg-brand-900 px-4 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continue <ArrowRight size={15} aria-hidden="true" />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};

// ─── Preset CBT: step 2 (filters) ─────────────────────────────────────────────

export const CbtPresetConfigurePage = () => {
  const { examTypeSlug } = useParams<{ examTypeSlug: string }>();
  const navigate = useNavigate();
  const { data: examTypes = [], isPending } = useElearnPublic<ExamType[]>(elearnKeys.examTypes, '/exam-types');
  const examType = examTypes.find((type) => type.slug === examTypeSlug);
  const scope = draftScope('PRESET', examTypeSlug ?? '');
  const [draft, setDraft] = useState<CbtDraft | null>(() => readCbtDraft(scope));

  useEffect(() => {
    if (!isPending && !examType) {
      navigate('/elearning/cbt', { replace: true });
    }
  }, [isPending, examType, navigate]);

  useEffect(() => {
    if (draft || isPending || !examType) return;
    navigate(`/elearning/cbt/${examType.slug}`, { replace: true });
  }, [draft, isPending, examType, navigate]);

  if (!draft || !examType) {
    if (isPending || !examType) return <div className="h-72 animate-pulse rounded border border-line bg-white" />;
    return (
      <EmptyState icon="graduation-cap" title="Choose your subjects first" message="Start the simulator setup again.">
        <Link
          to={`/elearning/cbt/${examType.slug}`}
          className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
        >
          Choose subjects
        </Link>
      </EmptyState>
    );
  }

  const config = examType.simulatorConfig ?? {};
  const requiredCount = Number(config.subjectCount ?? 4);
  const questionsPerSubject = Number(config.questionsPerSubject ?? 40);
  const durationMins = Number(config.durationMins ?? 120);
  const update = (patch: Partial<CbtDraft>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      writeCbtDraft(scope, next);
      return next;
    });
  };

  const proceed = () => {
    const normalized: CbtDraft = {
      ...draft,
      subjects: draft.subjects.slice(0, requiredCount).map((item) => ({ ...item, count: questionsPerSubject })),
      durationMins,
    };
    writeCbtDraft(scope, normalized);
    navigate(`/elearning/cbt/${examType.slug}/instructions`);
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate(`/elearning/cbt/${examType.slug}`)}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900"
      >
        <ArrowLeft size={14} aria-hidden="true" /> Back to subjects
      </button>
      <PageIntro
        eyebrow={`${examType.name} CBT Simulator · Setup`}
        title="Configure filters and timing"
        description={`${questionCountLabel(requiredCount, questionsPerSubject, durationMins)} Time and question counts are fixed for ${examType.name}; you can still refine which years and questions are drawn.`}
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
        <div className="space-y-5">
          <section className="border border-line bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="emerald">{examType.name} preset</Pill>
              <span className="text-xs font-semibold text-muted">Fixed timing and counts</span>
            </div>
            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
              <div className="rounded border border-line bg-cream/50 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-muted">Subjects</span>
                <span className="mt-1 block font-extrabold text-ink">{requiredCount} subjects</span>
              </div>
              <div className="rounded border border-line bg-cream/50 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-muted">Questions</span>
                <span className="mt-1 block font-extrabold text-ink">
                  {questionsPerSubject} per subject · {requiredCount * questionsPerSubject} total
                </span>
              </div>
              <div className="rounded border border-line bg-cream/50 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-muted">Time limit</span>
                <span className="mt-1 block font-extrabold text-ink">{formatMins(durationMins)} · fixed</span>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              {examType.description || `${examType.name} simulator`}
            </p>
          </section>

          <section className="space-y-4 border border-line bg-white p-4 sm:p-5">
            <div>
              <h2 className="font-display text-base font-extrabold text-ink">Advanced filters</h2>
              <p className="mt-1 text-xs text-muted">
                Optional filters for the years and question mix used in this session.
              </p>
            </div>
            <AdvancedFilters draft={draft} update={update} examType={examType} />
          </section>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/elearning/cbt/${examType.slug}`}
              className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 text-sm font-bold text-ink hover:border-brand-400"
            >
              Back
            </Link>
            <button
              type="button"
              onClick={proceed}
              className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-900 px-6 text-sm font-extrabold text-white transition hover:bg-brand-700"
            >
              Continue to instructions <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <aside className="border border-line bg-white p-4 lg:sticky lg:top-28">
          <h2 className="font-display text-base font-extrabold text-ink">Session summary</h2>
          <ul className="mt-3 space-y-1.5">
            {draft.subjects.map((item) => (
              <li key={item.subjectSlug} className="flex items-center justify-between gap-2 rounded border border-line bg-cream/40 px-2.5 py-2 text-xs">
                <span className="truncate font-extrabold text-ink">{item.subjectName}</span>
                <span className="shrink-0 font-bold text-brand-700">{questionsPerSubject} Qs</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Total questions</dt>
              <dd className="font-extrabold text-ink">{requiredCount * questionsPerSubject}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Duration</dt>
              <dd className="font-extrabold text-ink">{formatMins(durationMins)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Years</dt>
              <dd className="text-right font-extrabold text-ink">
                {draft.years.length
                  ? draft.years
                      .map((id) => examType?.years?.find((item) => item.id === id)?.label ?? id)
                      .join(', ')
                  : 'All years'}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
};

const questionCountLabel = (subjects: number, perSubject: number, duration: number) =>
  `${subjects} subjects × ${perSubject} objective questions = ${subjects * perSubject} questions in ${formatMins(duration)}.`;

// ─── Preset CBT: instruction sub-page ─────────────────────────────────────────

export const CbtPresetInstructionsPage = () => {
  const { examTypeSlug } = useParams<{ examTypeSlug: string }>();
  const navigate = useNavigate();
  const { user } = useElearnLearner();
  const { data: examTypes = [], isPending } = useElearnPublic<ExamType[]>(elearnKeys.examTypes, '/exam-types');
  const examType = examTypes.find((type) => type.slug === examTypeSlug);
  const scope = draftScope('PRESET', examTypeSlug ?? '');
  const [draft] = useState<CbtDraft | null>(() => readCbtDraft(scope));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isPending && !examType) navigate('/elearning/cbt', { replace: true });
  }, [isPending, examType, navigate]);
  useEffect(() => {
    if (!draft && !isPending && examType) navigate(`/elearning/cbt/${examType.slug}`, { replace: true });
  }, [draft, isPending, examType, navigate]);

  if (isPending || !examType) {
    return <div className="h-72 animate-pulse rounded border border-line bg-white" />;
  }
  if (!draft || draft.subjects.length === 0) {
    return (
      <EmptyState icon="graduation-cap" title="Choose your subjects first" message="Start the simulator setup again.">
        <Link
          to={`/elearning/cbt/${examType.slug}`}
          className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
        >
          Choose subjects
        </Link>
      </EmptyState>
    );
  }

  const config = examType.simulatorConfig ?? {};
  const questionsPerSubject = Number(config.questionsPerSubject ?? 40);
  const durationMins = Number(config.durationMins ?? 120);
  const instructions = String(config.instructions ?? '').trim();
  const instructionLines = (instructions || `${examType.name} CBT Instructions`).split(/\r?\n/).filter(Boolean);

  const start = async () => {
    setError(null);
    if (!user) {
      writeCbtDraft(scope, draft);
      const redirect = `${window.location.pathname}${window.location.search}`;
      navigate(`/elearning/login?redirect=${encodeURIComponent(redirect)}`);
      return;
    }
    setBusy(true);
    try {
      const session: CbtSessionStart = await createCbtSession({
        mode: 'PRESET',
        examTypeSlug: examType.slug,
        subjects: draft.subjects.map((item) => ({ subjectSlug: item.subjectSlug, count: questionsPerSubject })),
        examSchoolId: draft.examSchoolId || undefined,
        years: draft.years,
        yearStrategy: draft.yearStrategy,
        maxPerYear: draft.maxPerYear ? Number(draft.maxPerYear) : null,
        difficulty: draft.difficulty || undefined,
        topic: draft.topic.trim() || undefined,
      });
      clearCbtDraft(scope);
      navigate(`/elearning/cbt/session/${session.id}`);
    } catch (err: any) {
      setError(err?.message ?? 'Could not start CBT. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <button
        type="button"
        onClick={() => navigate(`/elearning/cbt/${examType.slug}/configure`)}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900"
      >
        <ArrowLeft size={14} aria-hidden="true" /> Back to settings
      </button>
      <PageIntro
        eyebrow={`${examType.name} CBT Simulator`}
        title={`${examType.name} CBT Instructions`}
        description="Read these instructions carefully before you start the CBT. You will not see them again once the exam starts."
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <section className="border border-line bg-white p-5 sm:p-7">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded bg-brand-50 text-brand-700">
              <ShieldCheck size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Before you begin</p>
              <h2 className="font-display text-lg font-extrabold text-ink">{examType.name} standard instructions</h2>
            </div>
          </div>
          <div className="mt-5 space-y-3 text-sm leading-relaxed text-ink/90">
            {instructionLines.map((line, index) => (
              <p key={index} className={index === 0 ? 'font-display text-base font-extrabold text-ink' : ''}>
                {line}
              </p>
            ))}
          </div>
          <div className="mt-5 rounded border border-brand-200 bg-brand-50/70 p-4 text-xs leading-relaxed text-brand-900">
            <p className="font-extrabold">During the test</p>
            <p className="mt-1">
              The timer starts immediately after you click Start CBT. Use the question palette to jump between questions and flag any question you want to review. Your answers are saved automatically, and the test is submitted automatically when the time runs out.
            </p>
          </div>
          <ErrorNote message={error} />
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              to={`/elearning/cbt/${examType.slug}/configure`}
              className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 text-sm font-bold text-ink hover:border-brand-400"
            >
              Back to settings
            </Link>
            <button
              type="button"
              onClick={start}
              disabled={busy}
              className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-900 px-6 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              {busy ? 'Preparing questions…' : 'Start CBT'}
            </button>
          </div>
        </section>

        <aside className="border border-line bg-white p-4">
          <h2 className="font-display text-base font-extrabold text-ink">Exam summary</h2>
          <ul className="mt-3 space-y-1.5">
            {draft.subjects.map((item) => (
              <li key={item.subjectSlug} className="flex items-center justify-between gap-2 rounded border border-line bg-cream/40 px-2.5 py-2 text-xs">
                <span className="truncate font-extrabold text-ink">{item.subjectName}</span>
                <span className="shrink-0 font-bold text-brand-700">{questionsPerSubject} Qs</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Exam type</dt>
              <dd className="font-extrabold text-ink">{examType.name}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Total questions</dt>
              <dd className="font-extrabold text-ink">{draft.subjects.length * questionsPerSubject}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Time</dt>
              <dd className="font-extrabold text-ink">{formatMins(durationMins)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-muted">Years</dt>
              <dd className="text-right font-extrabold text-ink">
                {draft.years.length
                  ? draft.years
                      .map((id) => examType?.years?.find((item) => item.id === id)?.label ?? id)
                      .join(', ')
                  : 'All years'}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
};

// ─── CBT room ─────────────────────────────────────────────────────────────────

export const CbtRoomPage = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const token = sessionId ? readCbtToken(sessionId) : null;
  const [session, setSession] = useState<CbtSessionInProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [deadline, setDeadline] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittingError, setSubmittingError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const answersRef = useRef(answers);
  const flaggedRef = useRef(flagged);
  answersRef.current = answers;
  flaggedRef.current = flagged;

  const goResult = useCallback(
    (result: PracticeResult) => {
      if (!sessionId) return;
      navigate(`/elearning/cbt/session/${sessionId}/result`, { replace: true, state: result });
    },
    [navigate, sessionId],
  );

  const load = useCallback(async () => {
    if (!sessionId || !token) {
      setError('This CBT session could not be found. Start a new CBT to continue.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data: any = await getCbtSession(sessionId, token);
      if (data?.result) {
        goResult(data.result as PracticeResult);
        return;
      }
      if (data?.status && data.status !== 'IN_PROGRESS') {
        try {
          const result = await getCbtResult(sessionId, token);
          goResult(result);
          return;
        } catch {
          /* fall through to error below */
        }
      }
      const sessionData = data as CbtSessionInProgress;
      if (!Array.isArray(sessionData.questions)) {
        throw new Error('Could not load this CBT session.');
      }
      setSession(sessionData);
      const initialAnswers: Record<string, any> = {};
      const initialFlagged = new Set<string>();
      for (const question of sessionData.questions) {
        const saved: any = (question as any).savedAnswer;
        if (saved !== undefined && saved !== null) initialAnswers[question.id] = saved;
        else if (typeof question.chosenOption === 'number') initialAnswers[question.id] = question.chosenOption;
        if (question.flagged) initialFlagged.add(question.id);
      }
      setAnswers(initialAnswers);
      setFlagged(initialFlagged);
      const serverNow = sessionData.serverNow ? new Date(sessionData.serverNow).getTime() : Date.now();
      const skew = serverNow - Date.now();
      const deadlineMs = new Date(sessionData.expiresAt).getTime() - skew;
      setDeadline(deadlineMs);
      setRemaining(Math.max(0, Math.round((deadlineMs - Date.now()) / 1000)));
    } catch (err: any) {
      setError(err?.message ?? 'Could not load this CBT session.');
    } finally {
      setLoading(false);
    }
  }, [sessionId, token, goResult]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitNow = useCallback(
    async (auto = false) => {
      if (!sessionId || !token || !session || submittingRef.current) return;
      if (!auto && !window.confirm('Submit your CBT now? You cannot change your answers after submitting.')) return;
      submittingRef.current = true;
      setSubmitting(true);
      setSubmittingError(null);
      const timeSpentSec = Math.max(
        0,
        Math.min(session.durationMins * 60, session.durationMins * 60 - Math.max(0, remaining)),
      );
      try {
        const result = await submitCbtSession(sessionId, token, {
          answers: answersRef.current,
          timeSpentSec,
        });
        goResult(result);
      } catch (err: any) {
        setSubmittingError(err?.message ?? 'Could not submit CBT. Please try again.');
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [sessionId, token, session, remaining, goResult],
  );

  // Countdown timer + auto submit.
  useEffect(() => {
    if (!session || !deadline) return;
    const tick = () => {
      const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) void submitNow(true);
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [session, deadline, submitNow]);

  // Best-effort autosave.
  useEffect(() => {
    if (!sessionId || !token || !session) return;
    const timer = window.setTimeout(() => {
      void saveCbtSession(sessionId, token, {
        answers,
        flagged: [...flagged],
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [answers, flagged, sessionId, token, session]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-sm font-semibold text-muted">
        <Loader2 size={22} className="animate-spin text-brand-700" aria-hidden="true" />
        Loading your CBT session…
      </div>
    );
  }

  if (error || !session) {
    return (
      <EmptyState icon="alert-circle" title="Could not open CBT" message={error ?? 'Session not found.'}>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-4 text-xs font-extrabold text-brand-800"
        >
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
        <Link
          to="/elearning/cbt"
          className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
        >
          Start a new CBT
        </Link>
      </EmptyState>
    );
  }

  const questions = session.questions;
  const question = questions[current];
  if (!question) {
    return (
      <EmptyState icon="file-question" title="No questions in this session" message="Start a new CBT to continue.">
        <Link to="/elearning/cbt" className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
          Start CBT
        </Link>
      </EmptyState>
    );
  }
  const answeredCount = questions.filter((item) => isAnsweredValue(item, answers[item.id])).length;
  const flaggedCount = questions.filter((item) => flagged.has(item.id)).length;
  const isFlagged = flagged.has(question.id);
  const isLast = current === questions.length - 1;
  const timerTone =
    remaining <= 60 ? 'bg-rose-600 text-white' : remaining <= 300 ? 'bg-amber-500 text-white' : 'bg-brand-900 text-white';

  const toggleFlag = () => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(question.id)) next.delete(question.id);
      else next.add(question.id);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white p-4">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
            {session.examType?.name} · {session.mode === 'PRESET' ? 'Fixed simulator' : 'Custom CBT'}
          </p>
          <h1 className="mt-0.5 font-display text-lg font-extrabold text-ink">
            {session.examType?.name} CBT Session
          </h1>
          <p className="mt-0.5 text-[11px] font-semibold text-muted">
            {answeredCount} of {questions.length} answered · {flaggedCount} flagged
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex min-h-11 items-center gap-2 rounded px-4 font-display text-lg font-extrabold tabular-nums ${timerTone}`}
            aria-label={`Time remaining: ${formatClock(remaining)}`}
          >
            <Clock size={17} aria-hidden="true" /> {formatClock(remaining)}
          </span>
          <button
            type="button"
            onClick={() => void submitNow(false)}
            disabled={submitting}
            className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-900 px-5 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            {submitting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
            Submit CBT
          </button>
        </div>
      </div>

      {submittingError && <ErrorNote message={submittingError} />}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <section className="border border-line bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-brand-900 px-2.5 py-1 text-[10px] font-extrabold text-white">
              Question {current + 1} of {questions.length}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
              <ElearnIcon name={subjectIconKey(question.subjectSlug, question.subjectIcon)} size={13} />
              {question.subjectName ?? question.subjectSlug}
            </span>
            {question.year && <Pill tone="slate">{question.year}</Pill>}
            <Pill tone="slate">{question.questionFormatLabel || formatLabel(getQuestionFormat(question))}</Pill>
            {(question.topic || (question.topics ?? []).length > 0) && (
              <Pill tone="emerald">{(question.topics ?? []).map((topic) => topic.name).join(' · ') || question.topic}</Pill>
            )}
            <button
              type="button"
              onClick={toggleFlag}
              aria-pressed={isFlagged}
              className={`ml-auto inline-flex min-h-9 items-center gap-1.5 rounded border px-3 text-[11px] font-extrabold transition ${
                isFlagged
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-line bg-white text-brand-800 hover:border-amber-300'
              }`}
            >
              <Flag size={13} aria-hidden="true" /> {isFlagged ? 'Flagged for review' : 'Flag for review'}
            </button>
          </div>

          <div className="mt-4">
            <QuestionAnswerInput
              question={question}
              value={answers[question.id]}
              onChange={(value) => setAnswers((prev) => ({ ...prev, [question.id]: value }))}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setCurrent((index) => Math.max(0, index - 1))}
              disabled={current === 0}
              className="inline-flex min-h-11 items-center gap-1.5 rounded border border-line bg-white px-4 text-sm font-bold text-ink hover:border-brand-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} aria-hidden="true" /> Previous
            </button>
            {!isLast ? (
              <button
                type="button"
                onClick={() => setCurrent((index) => Math.min(questions.length - 1, index + 1))}
                className="inline-flex min-h-11 items-center gap-1.5 rounded bg-brand-900 px-5 text-sm font-extrabold text-white hover:bg-brand-700"
              >
                Next <ChevronRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void submitNow(false)}
                disabled={submitting}
                className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-900 px-5 text-sm font-extrabold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                Submit CBT
              </button>
            )}
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-28">
          <section className="border border-line bg-white p-4">
            <h2 className="font-display text-sm font-extrabold text-ink">Question palette</h2>
            <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-6">
              {questions.map((item, index) => {
                const isCurrent = index === current;
                const answered = isAnsweredValue(item, answers[item.id]);
                const flag = flagged.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrent(index)}
                    aria-label={`Question ${index + 1}${answered ? ', answered' : ''}${flag ? ', flagged' : ''}`}
                    aria-current={isCurrent ? 'true' : undefined}
                    className={`relative flex h-9 items-center justify-center rounded border text-xs font-extrabold transition ${
                      isCurrent
                        ? 'border-brand-900 bg-brand-900 text-white'
                        : answered
                          ? 'border-brand-300 bg-brand-50 text-brand-900'
                          : 'border-line bg-white text-muted hover:border-brand-400'
                    }`}
                  >
                    {index + 1}
                    {flag && (
                      <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500 text-white">
                        <Flag size={8} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-semibold text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-900" /> Current
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm border border-brand-300 bg-brand-50" /> Answered
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Flagged
              </span>
            </div>
          </section>

          <section className="border border-line bg-white p-4">
            <h2 className="font-display text-sm font-extrabold text-ink">Session</h2>
            <ul className="mt-2 space-y-1.5">
              {(session.subjects ?? []).map((item) => {
                const answeredInSubject = questions.filter(
                  (q) => q.subjectSlug === item.subjectSlug && isAnsweredValue(q, answers[q.id]),
                ).length;
                return (
                  <li key={item.subjectSlug} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-ink">{item.subjectName}</span>
                    <span className="shrink-0 font-bold text-muted">
                      {answeredInSubject}/{item.count}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 border-t border-line pt-2 text-[10px] leading-relaxed text-muted">
              Answers are saved automatically as you go. Time remaining is enforced by the server.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
};

// ─── CBT result ───────────────────────────────────────────────────────────────

export const CbtResultPage = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const location = useLocation();
  const token = sessionId ? readCbtToken(sessionId) : null;
  const initial = (location.state as PracticeResult | null) ?? (sessionId ? readCbtResultLocal(sessionId) : null);
  const [result, setResult] = useState<PracticeResult | null>(initial);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (result) return;
    if (!sessionId || !token) {
      setLoading(false);
      setError('Result not found. Start a new CBT to continue.');
      return;
    }
    let active = true;
    setLoading(true);
    getCbtResult(sessionId, token)
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((err: any) => {
        if (active) setError(err?.message ?? 'Could not load this CBT result.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [result, sessionId, token]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-sm font-semibold text-muted">
        <Loader2 size={22} className="animate-spin text-brand-700" aria-hidden="true" />
        Loading your result…
      </div>
    );
  }

  if (!result) {
    return (
      <EmptyState icon="file-question" title="Result not available" message={error ?? 'Start a new CBT to see your result.'}>
        <Link to="/elearning/cbt" className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
          Start CBT
        </Link>
      </EmptyState>
    );
  }

  const questions = result.questions ?? [];
  const correctCount = questions.filter((q) => q.chosen != null && q.chosen === (q.answer ?? q.answerIndex)).length;
  const subjectBreakdown = (result.subjects ?? []).map((subject) => {
    const items = questions.filter((q) => q.subjectSlug === subject.subjectSlug);
    const correct = items.filter((q) => q.chosen != null && q.chosen === (q.answer ?? q.answerIndex)).length;
    return { ...subject, total: items.length, correct };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/elearning" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900">
          <ArrowLeft size={14} aria-hidden="true" /> Back to Elearning
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/elearning/me"
            className="inline-flex min-h-10 items-center rounded border border-line bg-white px-4 text-xs font-extrabold text-brand-800 hover:border-brand-400"
          >
            My Learning
          </Link>
          <Link
            to="/elearning/cbt"
            className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700"
          >
            Take another CBT <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <section className="overflow-hidden rounded border border-line bg-white">
        <div className={`relative overflow-hidden p-6 text-white sm:p-8 ${result.percent >= 50 ? 'bg-brand-900' : 'bg-brand-900'}`}>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(circle at 85% 15%, rgba(183,227,107,.22), transparent 42%), radial-gradient(circle at 8% 90%, rgba(11,107,58,.55), transparent 50%)',
            }}
          />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-lime-accent">
                {result.examType?.name ?? result.examTitle} · {result.mode === 'PRESET' ? 'Fixed Simulator' : 'Custom CBT'}
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                {result.percent}% · {result.percent >= 70 ? 'Excellent work!' : result.percent >= 50 ? 'Good effort!' : 'Keep practising!'}
              </h1>
              <p className="mt-2 text-sm text-white/80 max-w-xl">
                You scored {result.score} out of {result.total} ({correctCount} correct) in {formatClock(result.timeSpentSec)}.
                {result.saved ? ' This attempt has been saved to your account.' : ' Sign in as a student to save results and earn XP.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-extrabold">
                <span className="rounded bg-white/15 px-2.5 py-1">{formatMins(result.durationMins ?? 0)} session</span>
                <span className="rounded bg-white/15 px-2.5 py-1">{formatClock(result.timeSpentSec)} used</span>
                {!!result.xpEarned && <span className="rounded bg-lime-accent px-2.5 py-1 text-brand-900">+{result.xpEarned} XP</span>}
              </div>
            </div>
            <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-full border-4 border-lime-accent bg-black/20">
              <span className="font-display text-3xl font-extrabold">{result.percent}%</span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-white/70">Score</span>
            </div>
          </div>
        </div>

        {subjectBreakdown.length > 0 && (
          <div className="grid gap-0 divide-line border-t border-line sm:grid-cols-2 lg:grid-cols-4 sm:divide-x">
            {subjectBreakdown.map((subject) => (
              <div key={subject.subjectSlug} className="p-4">
                <p className="truncate text-xs font-extrabold text-ink">{subject.subjectName}</p>
                <p className="mt-1 text-[11px] font-semibold text-muted">
                  {subject.correct}/{subject.total} correct
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-50">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{ width: `${subject.total ? Math.round((subject.correct / subject.total) * 100) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {!result.saved && (
        <p className="rounded border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          You took this CBT as a guest, so the result is not saved to an account.{' '}
          <Link to="/elearning/login" className="font-extrabold underline">
            Sign in
          </Link>{' '}
          or{' '}
          <Link to="/elearning/register" className="font-extrabold underline">
            create a free account
          </Link>{' '}
          before your next CBT to earn XP and track progress.
        </p>
      )}

      <section>
        <SectionTitle eyebrow="Corrections" title="Review every question" />
        <div className="space-y-3">
          {questions.map((item, index) => {
            const chosen = item.chosen ?? null;
            const answered = isAnsweredValue(item, chosen);
            const isCorrect = isQuestionCorrect(item, chosen);
            const format = getQuestionFormat(item);
            const isAuto = format !== 'THEORY' && format !== 'PRACTICAL';
            const isFill = format === 'FILL_BLANK';
            const chosenList = format === 'MCQ_MULTIPLE' && Array.isArray(chosen) ? chosen.map(Number) : [];
            const blankStates: Record<string, boolean | undefined> = {};
            if (isFill && chosen && typeof chosen === 'object') {
              const config = (item.answerConfig ?? {}) as any;
              const blanks = Array.isArray(config.blanks) ? config.blanks : [];
              for (const blank of blanks) {
                const answer = String((chosen as any)?.[blank.id] ?? '').trim();
                const accepted = (blank.accepted ?? []).map((value: string) => String(value).trim().toLowerCase());
                blankStates[blank.id] = answer ? accepted.includes(answer.toLowerCase()) : false;
              }
            }
            return (
              <article key={item.id} className="border border-line bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-brand-900 px-2.5 py-1 text-[10px] font-extrabold text-white">
                    Q{index + 1}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
                    <ElearnIcon name={subjectIconKey(item.subjectSlug, item.subjectIcon)} size={13} />
                    {item.subjectName}
                  </span>
                  {item.year && <Pill tone="slate">{item.year}</Pill>}
                  <Pill tone={isAuto ? 'sky' : 'amber'}>{item.questionFormatLabel || formatLabel(format)}</Pill>
                  {(item.topic || (item.topics ?? []).length > 0) && (
                    <Pill tone="emerald">{(item.topics ?? []).map((topic) => topic.name).join(' · ') || item.topic}</Pill>
                  )}
                  <span
                    className={`ml-auto inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-extrabold ${
                      isCorrect
                        ? 'bg-brand-50 text-brand-800'
                        : !answered
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {isCorrect ? (
                      <><CheckCircle2 size={12} aria-hidden="true" /> Correct</>
                    ) : !answered ? (
                      <>Not answered</>
                    ) : (
                      <><XCircle size={12} aria-hidden="true" /> Incorrect</>
                    )}
                  </span>
                </div>
                {item.sharedContent && (
                  <div className="mt-3">
                    <SharedContentPanel shared={item.sharedContent} />
                  </div>
                )}
                <div className="mt-3">
                  <RichText
                    content={item.question}
                    className="text-sm font-semibold leading-relaxed text-ink"
                    blankValues={isFill && chosen && typeof chosen === 'object' ? chosen : undefined}
                    blankStates={blankStates}
                  />
                </div>
                {item.diagramUrl && (
                  <img
                    src={item.diagramUrl}
                    alt={`Diagram for question ${index + 1}`}
                    className="mt-3 max-h-64 w-auto max-w-full rounded border border-line bg-white object-contain p-1"
                  />
                )}
                {isFill ? (
                  <div className="mt-3 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs leading-relaxed text-brand-900">
                    <CorrectAnswerSummary question={item} />
                  </div>
                ) : (
                  item.options.length > 0 && (
                    <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                      {item.options.map((option, optionIndex) => {
                        const isAnswer = isCorrectOption(item, optionIndex);
                        const isChosen = format === 'MCQ_MULTIPLE' ? chosenList.includes(optionIndex) : Number(chosen) === optionIndex;
                        return (
                          <li
                            key={`${optionIndex}-${option}`}
                            className={`flex items-start gap-2 rounded border px-3 py-2 text-xs leading-relaxed ${
                              isAnswer
                                ? 'border-brand-300 bg-brand-50 font-bold text-brand-900'
                                : isChosen
                                  ? 'border-rose-300 bg-rose-50 text-rose-800'
                                  : 'border-line bg-cream/40 text-ink'
                            }`}
                          >
                            <span className="font-extrabold">{String.fromCharCode(65 + optionIndex)}.</span>
                            <RichText content={option} className="min-w-0 flex-1 text-xs leading-relaxed" />
                            <span className="ml-auto flex shrink-0 items-center gap-1 text-[10px] font-extrabold">
                              {isAnswer && (
                                <>
                                  <CheckCircle2 size={13} aria-hidden="true" /> Correct
                                </>
                              )}
                              {isChosen && !isAnswer && (
                                <>
                                  <XCircle size={13} aria-hidden="true" /> Your answer
                                </>
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )
                )}
                {!isAuto && item.modelAnswer && (
                  <div className="mt-3 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs leading-relaxed text-brand-900">
                    <p className="font-extrabold">Model answer</p>
                    <RichText content={item.modelAnswer} className="mt-1 text-xs text-brand-900" />
                  </div>
                )}
                {item.explanation && (
                  <div className="mt-3 rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs leading-relaxed text-brand-900">
                    <span className="font-extrabold">Explanation: </span>
                    <RichText content={item.explanation} className="mt-1 text-xs text-brand-900" />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
