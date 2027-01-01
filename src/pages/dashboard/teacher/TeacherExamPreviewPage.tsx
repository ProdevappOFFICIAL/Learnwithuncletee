import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Flag,
  RefreshCw,
} from 'lucide-react';
import { apiGet } from '@/lib/api';
import { ROUTES } from '@/routes/paths';
import { QuestionAttachment } from '@/components/exam/QuestionAttachment';
import { ErrorState, LoadingSkeleton } from '@/components/dashboard/DashboardUI';

const NewsContent = lazy(() => import('@/lib/mdxEditor').then((m) => ({ default: m.NewsContent })));

type PreviewQuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_IN_THE_BLANK' | string;

interface PreviewQuestion {
  id: string;
  type: PreviewQuestionType;
  question: string;
  question_file?: string | null;
  img?: string | null;
  subjectId?: string | null;
  subject?: { id: string; name: string } | null;
  order?: number;
  points?: number | null;
  options: string[];
  correct_answer?: string;
  explanation?: string | null;
}

interface PreviewPayload {
  previewOnly: boolean;
  exam: {
    id: string;
    exam_name: string;
    minutes: number;
    className?: string | null;
  };
  scope: { subjectId: string | null; classId: string | null };
  includeAnswers: boolean;
  questionCount: number;
  questions: PreviewQuestion[];
}

const hashString = (value: string) => {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

/** Deterministic shuffle so options stay put while the teacher navigates. */
const seededShuffle = (input: string[], seed: number) => {
  const list = [...input];
  let state = seed || 1;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

const norm = (value: unknown) => String(value ?? '').trim().toLowerCase();

const formatClock = (totalSeconds: number) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const TeacherExamPreviewPage = () => {
  const [params] = useSearchParams();
  const examId = params.get('examId') ?? '';
  const subjectId = params.get('subjectId') ?? '';
  const classId = params.get('classId') ?? '';

  const [includeAnswers, setIncludeAnswers] = useState(false);
  const [data, setData] = useState<PreviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState(0);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    if (!examId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiGet<PreviewPayload>('/course-assignments/preview', {
        examId,
        subjectId: subjectId || undefined,
        classId: classId || undefined,
        includeAnswers: includeAnswers ? 1 : undefined,
      });
      setData(res.data ?? null);
    } catch (err: any) {
      setError(err?.message ?? 'Could not load the exam preview.');
    } finally {
      setLoading(false);
    }
  }, [examId, subjectId, classId, includeAnswers]);

  useEffect(() => {
    void load();
  }, [load]);

  const questions = data?.questions ?? [];
  const total = questions.length;
  const examMetaKey = data?.exam ? `${data.exam.id}|${data.exam.minutes}` : '';

  // (Re)start the timer when a new exam loads. Toggling "Show answers" keeps
  // the same exam key so it never resets remaining time or answers.
  useEffect(() => {
    if (!examMetaKey) return;
    const minutes = Math.max(0, Number(data?.exam?.minutes) || 0);
    setDeadline(minutes > 0 ? Date.now() + minutes * 60 * 1000 : null);
    setNow(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examMetaKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = deadline == null ? null : Math.max(0, Math.ceil((deadline - now) / 1000));
  const usesTimer = deadline != null;
  const timeUp = usesTimer && remaining === 0;

  const optionsByQuestion = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const q of questions) {
      if (q.type === 'FILL_IN_THE_BLANK') {
        map[q.id] = [];
      } else if (q.type === 'TRUE_FALSE') {
        map[q.id] = ['True', 'False'];
      } else {
        const opts = (q.options ?? []).filter(Boolean);
        map[q.id] = seededShuffle(opts, hashString(q.id));
      }
    }
    return map;
  }, [questions]);

  const paletteGroups = useMemo(() => {
    const withIndex = questions.map((q, index) => ({ q, index }));
    const subjects = [...new Set(questions.map((q) => q.subject?.name ?? '').filter(Boolean))];
    if (subjects.length <= 1) return [{ subject: null as string | null, items: withIndex }];
    return subjects.map((subject) => ({
      subject,
      items: withIndex.filter(({ q }) => (q.subject?.name ?? '') === subject),
    }));
  }, [questions]);

  const resetPreview = () => {
    setAnswers({});
    setFlagged(new Set());
    setCurrent(0);
    const minutes = Math.max(0, Number(data?.exam?.minutes) || 0);
    setDeadline(minutes > 0 ? Date.now() + minutes * 60 * 1000 : null);
    setNow(Date.now());
  };

  const setAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const toggleFlag = (questionId: string) => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  if (!examId) {
    return (
      <div className="space-y-4">
        <Link to={ROUTES.teacherClasses} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-500">
          <ArrowLeft size={15} aria-hidden="true" /> Back to Assigned Courses
        </Link>
        <ErrorState message="Choose a course with an exam to preview." />
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <Link to={ROUTES.teacherClasses} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-500">
          <ArrowLeft size={15} aria-hidden="true" /> Back to Assigned Courses
        </Link>
        <div className="rounded border border-line bg-white p-5">
          <LoadingSkeleton rows={8} />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link to={ROUTES.teacherClasses} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-500">
          <ArrowLeft size={15} aria-hidden="true" /> Back to Assigned Courses
        </Link>
        <div className="rounded border border-line bg-white p-5">
          <ErrorState message={error} onRetry={load} />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const safeIndex = total === 0 ? 0 : Math.min(Math.max(current, 0), total - 1);
  const question = questions[safeIndex];
  const options = question ? optionsByQuestion[question.id] ?? [] : [];
  const userAnswer = question ? answers[question.id] ?? '' : '';
  const hasAnswer = userAnswer.trim().length > 0;
  const showAnswers = Boolean(data.includeAnswers && includeAnswers);
  const correctAnswer = question?.correct_answer ?? '';
  const isCorrect = showAnswers && hasAnswer && norm(userAnswer) === norm(correctAnswer);
  const started = total > 0;

  const goTo = (index: number) => {
    if (total === 0) return;
    setCurrent(Math.min(Math.max(index, 0), total - 1));
  };

  const renderAnswerInput = (q: PreviewQuestion) => {
    if (q.type === 'FILL_IN_THE_BLANK') {
      return (
        <div>
          <input
            value={answers[q.id] ?? ''}
            onChange={(event) => setAnswer(q.id, event.target.value)}
            placeholder="Type your answer here..."
            aria-label={`Preview answer for question ${safeIndex + 1}`}
            className="w-full rounded border border-line bg-white p-4 text-sm outline-none transition-colors focus:border-brand-500 focus:bg-brand-50/40 focus:ring-1 focus:ring-brand-500"
          />
          <p className="mt-2 text-xs text-muted">Preview only — this answer is not submitted or saved.</p>
        </div>
      );
    }

    return (
      <div className="space-y-3" role="radiogroup" aria-label={`Options for question ${safeIndex + 1}`}>
        {options.map((option, optionIndex) => {
          const selected = userAnswer === option;
          const optionIsCorrect = showAnswers && norm(option) === norm(correctAnswer);
          const optionIsWrongPick = showAnswers && selected && !optionIsCorrect;
          return (
            <button
              key={`${q.id}-${optionIndex}`}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setAnswer(q.id, option)}
              className={`group flex w-full items-center gap-4 rounded border p-4 text-left transition-colors ${
                optionIsCorrect
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                  : optionIsWrongPick
                    ? 'border-rose-400 bg-rose-50 text-rose-900'
                    : selected
                      ? 'border-brand-500 bg-brand-50 text-brand-800'
                      : 'border-line bg-white text-ink hover:border-brand-500'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                  optionIsCorrect
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : optionIsWrongPick
                      ? 'border-rose-400 bg-rose-400 text-white'
                      : selected
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-line bg-cream text-muted group-hover:border-brand-500 group-hover:text-brand-700'
                }`}
              >
                {q.type === 'TRUE_FALSE' ? option[0] : String.fromCharCode(65 + optionIndex)}
              </span>
              <span className="text-sm">{option}</span>
              {optionIsCorrect && <CheckCircle2 size={16} className="ml-auto shrink-0 text-emerald-600" aria-hidden="true" />}
            </button>
          );
        })}
        {options.length === 0 && (
          <p className="rounded border border-dashed border-line bg-cream px-4 py-3 text-xs text-muted">
            No options were configured for this question.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={ROUTES.teacherClasses}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-500"
          >
            <ArrowLeft size={14} aria-hidden="true" /> Back to Assigned Courses
          </Link>
          <h1 className="mt-1 truncate font-display text-xl font-extrabold text-ink">
            Preview Exam: {data.exam.exam_name}
          </h1>
          <p className="mt-0.5 text-xs font-semibold text-muted">
            {data.exam.className ? `${data.exam.className} · ` : ''}
            {total} question{total === 1 ? '' : 's'}
            {data.exam.minutes > 0 ? ` · ${data.exam.minutes} minutes` : ' · untimed'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIncludeAnswers((value) => !value)}
            aria-pressed={includeAnswers}
            className={`inline-flex min-h-10 items-center gap-2 rounded border px-3.5 text-xs font-extrabold transition ${
              includeAnswers
                ? 'border-brand-600 bg-brand-600 text-white hover:bg-brand-700'
                : 'border-line bg-white text-brand-800 hover:border-brand-400'
            }`}
          >
            {includeAnswers ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
            {includeAnswers ? 'Hide answers' : 'Show answers'}
          </button>
          <button
            type="button"
            onClick={resetPreview}
            className="inline-flex min-h-10 items-center gap-2 rounded border border-line bg-white px-3.5 text-xs font-extrabold text-brand-800 transition hover:border-brand-400"
          >
            <RefreshCw size={14} aria-hidden="true" /> Restart
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
        <span className="rounded bg-amber-900 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
          Preview only
        </span>
        <span>This simulates the student exam room. No session, answers or results are saved.</span>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={load} className="rounded border border-rose-300 bg-white px-3 py-1.5 font-extrabold text-rose-700">
            Try again
          </button>
        </div>
      )}

      {loading && (
        <p className="text-xs font-semibold text-muted" role="status">
          Updating preview...
        </p>
      )}

      {!started ? (
        <div className="rounded border border-dashed border-line bg-white px-5 py-12 text-center">
          <p className="font-display text-base font-extrabold text-ink">No questions in this exam yet</p>
          <p className="mt-1 text-sm text-muted">
            Add questions to the exam from the course questions page, then return here to preview it.
          </p>
          <Link
            to={`${ROUTES.teacherClasses}`}
            className="mt-4 inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-sm font-extrabold text-white hover:bg-brand-700"
          >
            Back to Assigned Courses
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_290px] xl:items-start">
          <div className="space-y-4">
            <article className="rounded border border-line bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-brand-700">
                    Question {safeIndex + 1} of {total}
                  </span>
                  {question.subject?.name && (
                    <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-700">
                      {question.subject.name}
                    </span>
                  )}
                  {typeof question.points === 'number' && question.points > 0 && (
                    <span className="rounded bg-cream px-2 py-0.5 text-[10px] font-extrabold text-muted">
                      {question.points} mark{question.points === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-extrabold ${
                      timeUp
                        ? 'border-rose-300 bg-rose-50 text-rose-700'
                        : 'border-line bg-cream/60 text-brand-900'
                    }`}
                    aria-live="polite"
                  >
                    <Clock size={13} aria-hidden="true" />
                    {usesTimer ? (timeUp ? 'Time up' : formatClock(remaining ?? 0)) : 'Untimed'}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFlag(question.id)}
                    aria-pressed={flagged.has(question.id)}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded border px-2.5 text-xs font-extrabold transition ${
                      flagged.has(question.id)
                        ? 'border-amber-400 bg-amber-50 text-amber-800'
                        : 'border-line bg-white text-muted hover:border-amber-300 hover:text-amber-800'
                    }`}
                  >
                    <Flag size={13} aria-hidden="true" className={flagged.has(question.id) ? 'fill-amber-500 text-amber-600' : ''} />
                    {flagged.has(question.id) ? 'Flagged' : 'Flag'}
                  </button>
                </div>
              </div>

              <div className="mt-5 text-base font-medium leading-relaxed text-ink">
                <Suspense fallback={<p className="whitespace-pre-wrap break-words">{question.question}</p>}>
                  <NewsContent key={question.id} markdown={question.question} />
                </Suspense>
              </div>

              {(question.question_file?.trim() || question.img?.trim()) && (
                <div className="mt-5">
                  <QuestionAttachment
                    key={question.question_file || question.img || question.id}
                    src={(question.question_file || question.img || '').trim()}
                    alt={`Question ${safeIndex + 1} attachment`}
                    onOpenImage={() => undefined}
                  />
                </div>
              )}

              <div className="mt-6">{renderAnswerInput(question)}</div>

              {showAnswers && (
                <div
                  className={`mt-6 rounded border p-4 text-sm ${
                    !hasAnswer
                      ? 'border-line bg-cream/50 text-muted'
                      : isCorrect
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-rose-200 bg-rose-50 text-rose-900'
                  }`}
                >
                  <p className="text-xs font-extrabold uppercase tracking-wide">
                    {!hasAnswer ? 'Not answered' : isCorrect ? 'Correct' : 'Incorrect'}
                  </p>
                  <p className="mt-1.5">
                    <span className="font-bold">Correct answer:</span> {correctAnswer || 'No answer key recorded.'}
                  </p>
                  {question.explanation?.trim() && (
                    <div className="mt-2 border-t border-black/10 pt-2 text-sm">
                      <p className="text-xs font-extrabold uppercase tracking-wide">Explanation</p>
                      <div className="mt-1">
                        <Suspense fallback={<p className="whitespace-pre-wrap">{question.explanation}</p>}>
                          <NewsContent key={`${question.id}-explanation`} markdown={question.explanation} />
                        </Suspense>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </article>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => goTo(safeIndex - 1)}
                disabled={safeIndex === 0}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-line bg-white px-6 text-sm font-bold text-ink transition hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft size={17} aria-hidden="true" /> Previous
              </button>
              <button
                type="button"
                onClick={() => goTo(safeIndex + 1)}
                disabled={safeIndex >= total - 1}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded bg-brand-900 px-6 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>

          <aside className="rounded border border-line bg-white p-4 xl:sticky xl:top-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-extrabold text-ink">Question palette</h2>
              <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-bold text-muted">
                {Object.values(answers).filter((value) => value.trim().length > 0).length} / {total} answered
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {paletteGroups.map((group) => (
                <div key={group.subject ?? 'all'}>
                  {group.subject && (
                    <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-muted">{group.subject}</p>
                  )}
                  <div className="grid grid-cols-6 gap-1.5">
                    {group.items.map(({ q, index }) => {
                      const answered = (answers[q.id] ?? '').trim().length > 0;
                      const isFlagged = flagged.has(q.id);
                      const isCurrent = index === safeIndex;
                      const correct = showAnswers && answered && norm(answers[q.id]) === norm(q.correct_answer);
                      const wrong = showAnswers && answered && !correct;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => goTo(index)}
                          aria-current={isCurrent ? 'true' : undefined}
                          aria-label={`Question ${index + 1}${answered ? ', answered' : ', unanswered'}${isFlagged ? ', flagged' : ''}`}
                          className={`relative flex h-9 items-center justify-center rounded border text-xs font-extrabold transition ${
                            showAnswers && correct
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : showAnswers && wrong
                                ? 'border-rose-400 bg-rose-400 text-white'
                                : answered
                                  ? 'border-brand-900 bg-brand-900 text-white'
                                  : 'border-line bg-white text-ink hover:border-brand-400'
                          } ${isCurrent ? 'ring-2 ring-brand-500 ring-offset-1' : ''}`}
                        >
                          {index + 1}
                          {isFlagged && (
                            <span
                              className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white bg-amber-400"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-line pt-3 text-[10px] font-semibold text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-900" aria-hidden="true" /> Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" /> Flagged
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-line bg-white" aria-hidden="true" /> Unanswered
              </span>
              {showAnswers && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" aria-hidden="true" /> Correct
                </span>
              )}
            </div>
            <p className="mt-3 rounded border border-line bg-cream/50 px-3 py-2 text-[10px] leading-relaxed text-muted">
              Preview mode is local only. Leaving or restarting this page discards your selections and nothing is recorded.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
};
