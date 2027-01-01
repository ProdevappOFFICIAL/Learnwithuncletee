import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { ElearnLink as Link, useElearnNavigate as useNavigate } from '@/elearning/host';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  ListChecks,
  RefreshCw,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { elearnKeys, useElearnPublic } from '../api';
import { ElearnIcon, subjectIconKey } from '../icons';
import type { PracticeExam, PracticeExamDetail, PracticeQuestion, PracticeResult } from '../types';
import { EmptyState, ExamCard, PageIntro, Pill, Ring, SectionTitle } from '../components/ElearningBits';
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
import { useElearning } from '../state';

const BODY_FILTERS: Array<'All' | PracticeExam['body']> = ['All', 'JAMB', 'WAEC', 'NECO', 'BECE', 'School'];
const PASS_MARK = 50;

export const PracticeListPage = () => {
  const { results } = useElearning();
  const [body, setBody] = useState<'All' | PracticeExam['body']>('All');
  const { data: exams = [], isPending, isError, refetch } = useElearnPublic<PracticeExam[]>(elearnKeys.practice, '/practice');
  const filtered = useMemo(() => exams.filter((exam) => body === 'All' || exam.body === body), [exams, body]);

  return (
    <div>
      <PageIntro
        eyebrow="CBT practice centre"
        title="Practice like it’s exam day"
        description="Curated timed CBT practice sets for JAMB, WAEC, NECO and BECE. Submit to see your score, corrections and explanations instantly — grading happens on the Elearn server."
      >
        <Link to="/elearning/ai" className="inline-flex min-h-10 items-center gap-1.5 rounded border border-brand-300 bg-brand-50 px-4 text-xs font-extrabold text-brand-800">
          Need help? Ask AI
        </Link>
      </PageIntro>

      <div className="mb-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter practice by exam body">
        {BODY_FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={body === item}
            onClick={() => setBody(item)}
            className={`min-h-9 rounded px-3.5 text-xs font-extrabold transition ${
              body === item ? 'bg-brand-900 text-white' : 'border border-line bg-white text-muted hover:border-brand-300 hover:text-brand-800'
            }`}
          >
            {item === 'All' ? 'All exams' : item}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-52 animate-pulse rounded border border-line bg-white" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState icon="wifi-off" title="Could not load practice sets" message="Check your connection and try again.">
          <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState icon="flask-conical" title="No practice sets here yet" message="Try another exam body." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((exam) => (
            <ExamCard key={exam.id} exam={exam} />
          ))}
        </div>
      )}

      {results.length > 0 && (
        <section className="mt-10">
          <SectionTitle eyebrow="Your history" title="Recent CBT attempts" />
          <ul className="overflow-hidden rounded border border-line bg-white">
            {results.slice(0, 6).map((result, index) => (
              <li key={result.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${index > 0 ? 'border-t border-line' : ''}`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${result.percent >= 70 ? 'bg-brand-100 text-brand-800' : result.percent >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                  {result.percent}%
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold text-ink">{result.examTitle}</span>
                  <span className="block text-[11px] text-muted">{result.score}/{result.total} correct · {result.date}</span>
                </span>
                <Link to={`/elearning/practice/${result.examId}/result`} state={result} className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-3 text-[11px] font-extrabold text-brand-800 hover:border-brand-400">
                  View corrections
                </Link>
                <Link to={`/elearning/practice/${result.examId}`} className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-3 text-[11px] font-extrabold text-brand-800 hover:border-brand-400">
                  <RefreshCw size={12} aria-hidden="true" /> Retry
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

function formatTime(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export const PracticeRoomPage = () => {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const { addResult } = useElearning();
  const { data: exam, isPending, isError, refetch } = useElearnPublic<PracticeExamDetail>(
    elearnKeys.practiceExam(examId ?? ''),
    examId ? `/practice/${encodeURIComponent(examId)}` : null,
  );

  const questions = useMemo<PracticeQuestion[]>(() => exam?.questions ?? [], [exam]);

  const [started, setStarted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState((exam?.durationMins ?? 0) * 60);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const finishedRef = useRef(false);

  const answeredCount = questions.filter((question) => isAnsweredValue(question, answers[question.id])).length;
  const totalSeconds = (exam?.durationMins ?? 0) * 60;
  const current = questions[index];

  // Set the timer once the exam definition arrives.
  useEffect(() => {
    if (exam) setTimeLeft(exam.durationMins * 60);
  }, [exam]);

  const finish = async () => {
    if (!exam || finishedRef.current) return;
    finishedRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await elearnApi.post<PracticeResult>(
        'learner',
        `/public/elearn/practice/${encodeURIComponent(exam.id)}/submit`,
        {
          answers,
          timeSpentSec: Math.max(0, totalSeconds - timeLeft),
        },
      );
      const result = res.data;
      try {
        sessionStorage.setItem(`lwu_elearning_result_${exam.id}`, JSON.stringify(result));
      } catch {
        /* ignore */
      }
      addResult(result);
      setSubmitted(true);
      navigate(`/elearning/practice/${exam.id}/result`, { replace: true, state: result });
    } catch (err: any) {
      finishedRef.current = false;
      setSubmitError(err?.message ?? 'Could not submit your CBT. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    if (!started || submitted) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          window.setTimeout(() => finishRef.current?.(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, submitted]);

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="h-64 animate-pulse rounded border border-line bg-white" />
      </div>
    );
  }

  if (isError || !exam) {
    return (
      <EmptyState icon="flask-conical" title="Practice set not found" message="Choose another exam from the practice centre.">
        <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-4 text-xs font-extrabold text-brand-800">
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
        <Link to="/elearning/practice" className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
          Back to practice
        </Link>
      </EmptyState>
    );
  }

  if (questions.length === 0) {
    return (
      <EmptyState icon="pen-line" title="No questions in this set yet" message="Try another practice exam.">
        <Link to="/elearning/practice" className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
          Back to practice
        </Link>
      </EmptyState>
    );
  }

  if (!started) {
    return (
      <div className="mx-auto max-w-2xl">
        <Link to="/elearning/practice" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900">
          <ArrowLeft size={14} aria-hidden="true" /> Practice centre
        </Link>
        <div className="rounded border border-line bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="emerald">{exam.body}</Pill>
            <Pill tone="slate">{exam.difficulty}</Pill>
            <span className="ml-auto text-[11px] font-semibold text-muted">{exam.attempts.toLocaleString()} attempts</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-ink sm:text-3xl">{exam.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{exam.description}</p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { icon: ListChecks, label: 'Questions', value: String(questions.length) },
              { icon: Timer, label: 'Time limit', value: `${exam.durationMins} minutes` },
              { icon: Trophy, label: 'Pass mark', value: `${exam.passMark ?? PASS_MARK}%` },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded border border-line bg-white px-4 py-3">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-muted">
                    <Icon size={12} aria-hidden="true" /> {item.label}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-ink">{item.value}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-5 rounded border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950">
            <p className="font-extrabold uppercase tracking-wide text-amber-800">Before you start</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>The timer starts as soon as you click “Start CBT”. When time runs out your answers are submitted automatically.</li>
              <li>Use the question palette to jump around, and flag questions to come back to them.</li>
              <li>Answers are graded on the Elearn server; if you are signed in, the attempt is saved to your account.</li>
            </ul>
          </div>

          {submitError && (
            <p role="alert" className="mt-4 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">{submitError}</p>
          )}

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                finishedRef.current = false;
                setAnswers({});
                setFlagged({});
                setIndex(0);
                setTimeLeft(totalSeconds);
                setSubmitError(null);
                setStarted(true);
              }}
              className="inline-flex min-h-12 items-center gap-2 rounded bg-brand-900 px-6 text-sm font-extrabold text-white hover:bg-brand-700"
            >
              Start CBT <ArrowRight size={15} aria-hidden="true" />
            </button>
            <Link to="/elearning/practice" className="inline-flex min-h-12 items-center rounded border border-line px-5 text-sm font-bold text-muted hover:text-ink">
              Choose another
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const lowTime = timeLeft <= 60;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded border border-line bg-white px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">CBT in progress</p>
          <h1 className="truncate font-display text-base font-extrabold text-ink sm:text-lg">{exam.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex min-h-10 items-center gap-1.5 rounded px-3.5 text-sm font-extrabold tabular-nums ${lowTime ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' : 'bg-brand-50 text-brand-800'}`} aria-live="polite">
            <Clock size={15} aria-hidden="true" /> {formatTime(timeLeft)}
          </span>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              if (answeredCount < questions.length && !window.confirm(`You still have ${questions.length - answeredCount} unanswered question(s). Submit anyway?`)) return;
              finish();
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {submitting ? 'Submitting…' : 'Submit CBT'}
          </button>
        </div>
      </div>

      {submitError && (
        <p role="alert" className="mb-4 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">{submitError}</p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section className="rounded border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-brand-900 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white">
                Question {index + 1} of {questions.length}
              </span>
              <Pill tone="slate">{current.questionFormatLabel || formatLabel(getQuestionFormat(current))}</Pill>
              {current.topic && <Pill tone="slate">{current.topic}</Pill>}
            </div>
            <button
              type="button"
              onClick={() => setFlagged((prev) => ({ ...prev, [current.id]: !prev[current.id] }))}
              aria-pressed={Boolean(flagged[current.id])}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded border px-3 text-[11px] font-extrabold transition ${
                flagged[current.id] ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-line text-muted hover:text-ink'
              }`}
            >
              <Flag size={13} aria-hidden="true" /> {flagged[current.id] ? 'Flagged' : 'Flag for review'}
            </button>
          </div>

          <div className="mt-4">
            <QuestionAnswerInput
              question={current}
              value={answers[current.id]}
              onChange={(value) => setAnswers((prev) => ({ ...prev, [current.id]: value }))}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((value) => Math.max(0, value - 1))}
              className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line px-4 text-xs font-bold text-ink hover:border-brand-400 disabled:opacity-40"
            >
              <ArrowLeft size={14} aria-hidden="true" /> Previous
            </button>
            <span className="text-[11px] font-semibold text-muted">{answeredCount} of {questions.length} answered</span>
            {index < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((value) => Math.min(questions.length - 1, value + 1))}
                className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700"
              >
                Next question <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                disabled={submitting}
                className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {submitting ? 'Submitting…' : 'Finish & submit'} <CheckCircle2 size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </section>

        <aside className="rounded border border-line bg-white p-4 lg:sticky lg:top-32 lg:self-start">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Question palette</p>
          <div className="mt-3 grid grid-cols-8 gap-1.5 lg:grid-cols-5">
            {questions.map((question, questionIndex) => {
              const isCurrent = questionIndex === index;
              const isAnswered = isAnsweredValue(question, answers[question.id]);
              const isFlagged = Boolean(flagged[question.id]);
              return (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => setIndex(questionIndex)}
                  aria-label={`Question ${questionIndex + 1}${isAnswered ? ', answered' : ''}${isFlagged ? ', flagged' : ''}`}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={`relative flex h-9 items-center justify-center rounded text-[11px] font-extrabold transition ${
                    isCurrent ? 'bg-brand-900 text-white ring-2 ring-brand-300' : isAnswered ? 'bg-brand-100 text-brand-800' : 'border border-line bg-white text-muted hover:border-brand-300'
                  }`}
                >
                  {questionIndex + 1}
                  {isFlagged && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500" />}
                </button>
              );
            })}
          </div>
          <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-[10px] font-semibold text-muted">
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-brand-900" /> Current</p>
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-brand-100 ring-1 ring-brand-200" /> Answered</p>
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-line bg-white" /> Not answered</p>
            <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Flagged for review</p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export const PracticeResultPage = () => {
  const { examId } = useParams<{ examId: string }>();
  const location = useLocation();
  const [stored, setStored] = useState<PracticeResult | null>(null);
  const [reviewMode, setReviewMode] = useState<'all' | 'wrong'>('all');

  useEffect(() => {
    const fromState = location.state as PracticeResult | null;
    if (fromState?.questions) {
      setStored(fromState);
      return;
    }
    if (!examId) return;
    try {
      const raw = sessionStorage.getItem(`lwu_elearning_result_${examId}`);
      if (raw) setStored(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, [examId, location.state]);

  if (!stored) {
    return (
      <EmptyState icon="bar-chart" title="No result to show yet" message="Take a practice CBT first, then your score and full corrections will appear here.">
        <Link to={examId ? `/elearning/practice/${examId}` : '/elearning/practice'} className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
          Start practice
        </Link>
      </EmptyState>
    );
  }

  const questions = stored.questions ?? [];
  const wrongCount = questions.filter((q) => !isQuestionCorrect(q, stored.answers[q.id])).length;
  const unanswered = questions.filter((q) => !isAnsweredValue(q, stored.answers[q.id])).length;
  const passed = stored.percent >= PASS_MARK;
  const visibleQuestions = reviewMode === 'wrong' ? questions.filter((q) => !isQuestionCorrect(q, stored.answers[q.id])) : questions;

  return (
    <div>
      <Link to="/elearning/practice" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900">
        <ArrowLeft size={14} aria-hidden="true" /> Practice centre
      </Link>

      <section className="grid gap-5 rounded border border-line bg-white p-6 sm:p-8 lg:grid-cols-[auto_1fr] lg:items-center">
        <div className="flex justify-center">
          <Ring value={stored.percent} size={132} stroke={11} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-700">CBT result</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-ink sm:text-3xl">
            {passed ? 'Great work! ' : 'Keep practising — you’ve got this '}
          </h1>
          <p className="mt-1 text-sm text-muted">{stored.examTitle}</p>
          {stored.saved === false && (
            <p className="mt-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
              You played as a guest — this attempt was not saved to an account.{' '}
              <Link to="/elearning/login" className="font-extrabold underline">Sign in as a student</Link> to save results and earn XP.
            </p>
          )}
          {typeof stored.xpEarned === 'number' && stored.xpEarned > 0 && stored.saved !== false && (
            <p className="mt-2 inline-flex items-center gap-1 rounded bg-brand-50 px-2.5 py-1 text-[10px] font-extrabold text-brand-900">
              +{stored.xpEarned} XP earned
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded bg-brand-50 px-3 py-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-brand-700">Score</p>
              <p className="text-lg font-extrabold text-brand-900">{stored.score}/{stored.total}</p>
            </div>
            <div className="rounded bg-rose-50 px-3 py-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-rose-700">Wrong</p>
              <p className="text-lg font-extrabold text-rose-950">{wrongCount}</p>
            </div>
            <div className="rounded bg-amber-50 px-3 py-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-amber-700">Skipped</p>
              <p className="text-lg font-extrabold text-amber-950">{unanswered}</p>
            </div>
            <div className="rounded bg-sky-50 px-3 py-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-sky-700">Time used</p>
              <p className="text-lg font-extrabold text-sky-950">{formatTime(stored.timeSpentSec)}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/elearning/practice/${stored.examId}`} className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700">
              <RefreshCw size={13} aria-hidden="true" /> Retake this CBT
            </Link>
            <Link to="/elearning/practice" className="inline-flex min-h-10 items-center rounded border border-line px-4 text-xs font-bold text-ink hover:border-brand-400">
              More practice sets
            </Link>
            <Link to="/elearning/ai" className="inline-flex min-h-10 items-center rounded border border-brand-300 bg-brand-50 px-4 text-xs font-extrabold text-brand-800">
              Ask AI to explain mistakes
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-700">Corrections</p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-ink">Review every question</h2>
          </div>
          <div className="flex gap-1.5">
            {(['all', 'wrong'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setReviewMode(mode)}
                className={`min-h-9 rounded px-3.5 text-xs font-extrabold ${
                  reviewMode === mode ? 'bg-brand-900 text-white' : 'border border-line bg-white text-muted hover:text-brand-800'
                }`}
              >
                {mode === 'all' ? `All (${questions.length})` : `Wrong only (${wrongCount})`}
              </button>
            ))}
          </div>
        </div>

        {visibleQuestions.length === 0 ? (
          <EmptyState icon="check-circle" title="No wrong answers — perfect score!" message="Switch to “All” to review your correct answers." />
        ) : (
          <ol className="space-y-3">
            {visibleQuestions.map((question) => {
              const questionNumber = questions.findIndex((item) => item.id === question.id) + 1;
              const chosen = stored.answers[question.id];
              const answered = isAnsweredValue(question, chosen);
              const correct = isQuestionCorrect(question, chosen);
              const format = getQuestionFormat(question);
              const isAuto = format !== 'THEORY' && format !== 'PRACTICAL';
              const isFill = format === 'FILL_BLANK';
              const chosenList = format === 'MCQ_MULTIPLE' && Array.isArray(chosen) ? chosen.map(Number) : [];
              const blankStates: Record<string, boolean | undefined> = {};
              if (isFill && chosen && typeof chosen === 'object') {
                const config = (question.answerConfig ?? {}) as any;
                const blanks = Array.isArray(config.blanks) ? config.blanks : [];
                for (const blank of blanks) {
                  const answer = String((chosen as any)?.[blank.id] ?? '').trim();
                  const accepted = (blank.accepted ?? []).map((item: string) => String(item).trim().toLowerCase());
                  blankStates[blank.id] = answer ? accepted.includes(answer.toLowerCase()) : false;
                }
              }
              return (
                <li key={question.id} className="rounded border border-line bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-brand-900 px-2.5 py-0.5 text-[10px] font-extrabold text-white">Q{questionNumber}</span>
                    <Pill tone={isAuto ? 'sky' : 'amber'}>{question.questionFormatLabel || formatLabel(format)}</Pill>
                    <span className="text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
                      <ElearnIcon name={subjectIconKey(question.subjectSlug, question.subjectIcon)} size={13} />{' '}
                      {question.subjectName ?? question.subjectSlug} · {(question.topics ?? []).map((topic) => topic.name).join(' · ') || question.topic}
                    </span>
                    <span className={`ml-auto inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-[10px] font-extrabold ${correct ? 'bg-brand-50 text-brand-800' : !answered ? 'bg-amber-50 text-amber-800' : 'bg-rose-50 text-rose-800'}`}>
                      {correct ? (<><CheckCircle2 size={12} aria-hidden="true" /> Correct</>) : !answered ? (<><AlertTriangle size={12} aria-hidden="true" /> Not answered</>) : (<><XCircle size={12} aria-hidden="true" /> Wrong</>)}
                    </span>
                  </div>
                  {question.sharedContent && (
                    <div className="mt-2.5">
                      <SharedContentPanel shared={question.sharedContent} />
                    </div>
                  )}
                  <div className="mt-2.5">
                    <RichText
                      content={question.question}
                      className="text-sm font-extrabold leading-relaxed text-ink"
                      blankValues={isFill && chosen && typeof chosen === 'object' ? chosen : undefined}
                      blankStates={blankStates}
                    />
                  </div>
                  {question.diagramUrl && (
                    <img src={question.diagramUrl} alt="Question diagram" className="mt-2.5 max-h-60 w-auto max-w-full rounded border border-line bg-white object-contain p-1" />
                  )}
                  {isFill ? (
                    <div className="mt-2.5 rounded border border-brand-100 bg-brand-50/70 px-3 py-2 text-xs leading-relaxed text-brand-900">
                      <CorrectAnswerSummary question={question} />
                    </div>
                  ) : (
                    question.options.length > 0 && (
                      <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                        {question.options.map((option, optionIndex) => {
                          const isCorrect = isCorrectOption(question, optionIndex);
                          const isChosen = format === 'MCQ_MULTIPLE' ? chosenList.includes(optionIndex) : Number(chosen) === optionIndex;
                          return (
                            <li
                              key={`${optionIndex}-${option}`}
                              className={`flex items-start gap-2 rounded border px-3 py-2 text-xs ${
                                isCorrect ? 'border-brand-300 bg-brand-50 font-bold text-brand-900' : isChosen ? 'border-rose-300 bg-rose-50 text-rose-900' : 'border-line bg-white text-ink'
                              }`}
                            >
                              <span className="font-extrabold">{String.fromCharCode(65 + optionIndex)}.</span>
                              <RichText content={option} className="min-w-0 flex-1 text-xs leading-relaxed" />
                              {isCorrect && <CheckCircle2 size={14} className="shrink-0 text-brand-600" aria-hidden="true" />}
                              {isChosen && !isCorrect && <XCircle size={14} className="shrink-0 text-rose-600" aria-hidden="true" />}
                            </li>
                          );
                        })}
                      </ul>
                    )
                  )}
                  {!isAuto && question.modelAnswer && (
                    <div className="mt-2.5 rounded border border-brand-100 bg-brand-50/70 px-3 py-2 text-xs leading-relaxed text-brand-900">
                      <p className="font-extrabold">Model answer</p>
                      <RichText content={question.modelAnswer} className="mt-1 text-xs text-brand-900" />
                    </div>
                  )}
                  {question.explanation && (
                    <div className="mt-2.5 rounded border border-brand-100 bg-brand-50/70 px-3 py-2 text-xs leading-relaxed text-brand-900">
                      <span className="font-extrabold">Explanation: </span>
                      <RichText content={question.explanation} className="mt-1 text-xs text-brand-900" />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
};
