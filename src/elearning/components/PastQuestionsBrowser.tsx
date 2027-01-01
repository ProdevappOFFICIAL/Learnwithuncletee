import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  RefreshCw,
  Search,
} from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import type { ElearningSubject, ExamType, PastQuestion, PastQuestionsResponse } from '../types';
import { ElearnIcon, subjectIconKey } from '../icons';
import { EmptyState, Pill } from './ElearningBits';
import { RichText } from './RichText';
import { CorrectAnswerSummary, SharedContentPanel } from './QuestionDisplay';
import { formatLabel, getQuestionFormat, isAutoQuestion, isCorrectOption } from '../questionUtils';

const PAGE_SIZE = 10;

const QUESTION_TYPES = ['Objective', 'Theory', 'Practical'] as const;

const pageNumbers = (page: number, pages: number): Array<number | '…'> => {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);
  const set = new Set<number>([1, pages, page - 1, page, page + 1]);
  const sorted = [...set].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  const out: Array<number | '…'> = [];
  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
};

const QuestionItem = ({
  item,
  number,
  showSubject,
}: {
  item: PastQuestion;
  number: number;
  showSubject: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const auto = isAutoQuestion(item);
  const format = getQuestionFormat(item);
  const topicNames = (item.topics ?? []).map((topic) => topic.name).filter(Boolean);
  const topicLabel = topicNames.length ? topicNames.join(' · ') : item.topic;
  return (
    <article className="border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-brand-900 px-2.5 py-1 text-[10px] font-extrabold text-white">
          Question {number}
        </span>
        <Pill tone="emerald">{item.examTypeName || item.examTypeSlug}</Pill>
        {item.year ? <Pill tone="slate">{item.year}</Pill> : null}
        {item.questionType ? (
          <Pill tone={auto ? 'sky' : 'amber'}>{item.questionFormatLabel || formatLabel(format)}</Pill>
        ) : null}
        {(showSubject || item.subjectName) && (
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
            <ElearnIcon name={subjectIconKey(item.subjectSlug, item.subjectIcon)} size={13} />
            {item.subjectName ?? item.subjectSlug}
          </span>
        )}
        {topicLabel && <span className="ml-auto text-right text-[10px] font-semibold text-muted">{topicLabel}</span>}
      </div>

      {item.sharedContent && (
        <div className="mt-3">
          <SharedContentPanel shared={item.sharedContent} />
        </div>
      )}

      <RichText
        content={item.question}
        className="mt-3 text-sm font-semibold leading-relaxed text-ink sm:text-[15px]"
      />

      {item.diagramUrl && (
        <figure className="mt-3">
          <img
            src={item.diagramUrl}
            alt={`Diagram for question ${number} on ${item.topic || 'this topic'}`}
            className="max-h-80 w-auto max-w-full rounded border border-line bg-white object-contain p-1"
            loading="lazy"
          />
          <figcaption className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-muted">
            <ImageIcon size={11} aria-hidden="true" /> Diagram
          </figcaption>
        </figure>
      )}

      {format !== 'FILL_BLANK' && item.options.length > 0 && (
        <ol className="mt-3 grid gap-2 sm:grid-cols-2">
          {item.options.map((option, index) => {
            const isAnswer = open && isCorrectOption(item, index);
            return (
              <li
                key={`${index}-${option}`}
                className={`flex items-start gap-2 rounded border px-3 py-2 text-xs leading-relaxed ${
                  isAnswer
                    ? 'border-brand-300 bg-brand-50 font-bold text-brand-900'
                    : 'border-line bg-cream/40 text-ink'
                }`}
              >
                <span className="font-extrabold">{String.fromCharCode(65 + index)}.</span>
                <RichText content={option} className="min-w-0 flex-1 text-xs leading-relaxed" />
                {isAnswer && (
                  <CheckCircle2 size={13} className="ml-auto shrink-0 text-brand-600" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-9 items-center rounded border border-line px-3 text-xs font-bold text-brand-800 transition hover:border-brand-500 hover:bg-brand-50"
          aria-expanded={open}
        >
          {open ? 'Hide answer' : auto ? 'Show answer & explanation' : 'Show model answer & guide'}
        </button>
      </div>

      {open && (
        <div className="mt-3 space-y-2 rounded border border-brand-200 bg-brand-50 px-3.5 py-3 text-xs leading-relaxed text-brand-900">
          {auto ? (
            <>
              <CorrectAnswerSummary question={item} />
              {item.explanation ? (
                <RichText content={item.explanation} className="text-xs leading-relaxed text-brand-900" />
              ) : null}
            </>
          ) : (
            <>
              {item.modelAnswer && (
                <div>
                  <span className="font-extrabold">Model answer: </span>
                  <RichText content={item.modelAnswer} className="mt-1 text-xs text-brand-900" />
                </div>
              )}
              {item.explanation && (
                <div>
                  <span className="font-extrabold">Marking guide: </span>
                  <RichText content={item.explanation} className="mt-1 text-xs text-brand-900" />
                </div>
              )}
              {!item.modelAnswer && !item.explanation && (
                <p className="italic text-muted">No model answer has been added yet.</p>
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
};

/**
 * Past-question browser used on the global Past Questions page and on
 * Study -> Subject -> Past Questions. Filters/pagination live in the URL.
 */
export const PastQuestionsBrowser = ({
  subjectSlug,
  showSubjectFilter = false,
}: {
  subjectSlug?: string;
  showSubjectFilter?: boolean;
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const examType = searchParams.get('examType') ?? '';
  const examSchool = searchParams.get('examSchool') ?? '';
  const year = searchParams.get('year') ?? '';
  const questionType = searchParams.get('type') ?? '';
  const topic = searchParams.get('topic') ?? '';
  const q = searchParams.get('q') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const subjectFilter = subjectSlug ?? (showSubjectFilter ? searchParams.get('subject') ?? '' : '');

  const [searchInput, setSearchInput] = useState(q);
  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  const { data: examTypes = [] } = useElearnPublic<ExamType[]>(elearnKeys.examTypes, '/exam-types');
  const { data: subjects = [] } = useElearnPublic<ElearningSubject[]>(['elearn-subjects'], '/subjects');

  const queryKey = useMemo(
    () =>
      elearnKeys.pastQuestions({
        subject: subjectFilter,
        examType,
        examSchool,
        year,
        questionType,
        topic,
        q,
        page,
        limit: PAGE_SIZE,
      }),
    [subjectFilter, examType, examSchool, year, questionType, topic, q, page],
  );

  const apiQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (subjectFilter) params.set('subject', subjectFilter);
    if (examType) params.set('examType', examType);
    if (examSchool) params.set('examSchoolId', examSchool);
    if (year) params.set('year', year);
    if (questionType) params.set('questionType', questionType);
    if (topic) params.set('topic', topic);
    if (q) params.set('q', q);
    params.set('page', String(page));
    params.set('limit', String(PAGE_SIZE));
    return params.toString();
  }, [subjectFilter, examType, examSchool, year, questionType, topic, q, page]);

  const { data, isPending, isError, refetch, isFetching } = useElearnPublic<PastQuestionsResponse>(
    queryKey,
    `/past-questions?${apiQuery}`,
  );

  const updateParams = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined || value === '' || (key === 'page' && Number(value) <= 1)) next.delete(key);
      else next.set(key, String(value));
    });
    if (!('page' in patch)) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const selectedExamType = examTypes.find((type) => type.slug === examType);
  const yearOptions = useMemo(() => {
    const set = new Set<string>();
    const types = selectedExamType ? [selectedExamType] : examTypes;
    types.forEach((type) => {
      (type.years ?? []).forEach((item) => {
        if (examSchool && (item.examSchoolId ?? '') !== examSchool) return;
        set.add(item.label ?? String(item.year));
      });
    });
    return [...set].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [examTypes, selectedExamType, examSchool]);

  const onExamTypeChange = (value: string) => {
    const nextType = examTypes.find((type) => type.slug === value);
    updateParams({ examType: value, examSchool: '', year: nextType ? year : '' });
  };
  const onExamSchoolChange = (value: string) => updateParams({ examSchool: value, year: '' });

  const facets = data?.facets;
  const topics = facets?.topics ?? [];
  const meta = data?.meta;
  const items = data?.items ?? [];
  const showSubject = showSubjectFilter || !subjectSlug;

  return (
    <div className="space-y-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          updateParams({ q: searchInput.trim() });
        }}
        role="search"
        className="flex flex-col gap-2 border border-line bg-white p-4 sm:flex-row sm:items-center"
      >
        <label className="relative block flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search past questions by keyword or topic…"
            aria-label="Search past questions"
            className="min-h-11 w-full rounded border border-line bg-cream pl-10 pr-3 text-sm text-ink outline-none transition focus:border-brand-500 focus:bg-white"
          />
        </label>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded bg-brand-900 px-5 text-sm font-bold text-white transition hover:bg-brand-700"
        >
          <Search size={15} aria-hidden="true" /> Search
        </button>
      </form>

      <div className="grid gap-3 border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        {showSubjectFilter && (
          <label className="block text-[11px] font-extrabold text-ink">
            Subject
            <select
              value={subjectFilter}
              onChange={(event) => updateParams({ subject: event.target.value })}
              className="mt-1.5 min-h-10 w-full rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
            >
              <option value="">All subjects</option>
              {subjects.map((subject) => (
                <option key={subject.slug} value={subject.slug}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-[11px] font-extrabold text-ink">
          Exam type
          <select
            value={examType}
            onChange={(event) => onExamTypeChange(event.target.value)}
            className="mt-1.5 min-h-10 w-full rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
          >
            <option value="">All exam types</option>
            {(facets?.examTypes ?? examTypes).map((type) => (
              <option key={type.slug} value={type.slug}>
                {type.name}
              </option>
            ))}
          </select>
        </label>
        {selectedExamType?.usesExamSchools && (selectedExamType.schools?.length ?? 0) > 0 && (
          <label className="block text-[11px] font-extrabold text-ink">
            Exam school
            <select
              value={examSchool}
              onChange={(event) => onExamSchoolChange(event.target.value)}
              className="mt-1.5 min-h-10 w-full rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
            >
              <option value="">All exam schools</option>
              {(selectedExamType.schools ?? []).map((school) => (
                <option key={school.id} value={school.id}>
                  {school.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-[11px] font-extrabold text-ink">
          Year
          <select
            value={year}
            onChange={(event) => updateParams({ year: event.target.value })}
            className="mt-1.5 min-h-10 w-full rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
          >
            <option value="">All years</option>
            {yearOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[11px] font-extrabold text-ink">
          Question type
          <select
            value={questionType}
            onChange={(event) => updateParams({ type: event.target.value })}
            className="mt-1.5 min-h-10 w-full rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
          >
            <option value="">All types</option>
            {QUESTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[11px] font-extrabold text-ink">
          Topic
          <select
            value={topic}
            onChange={(event) => updateParams({ topic: event.target.value })}
            className="mt-1.5 min-h-10 w-full rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
          >
            <option value="">All topics</option>
            {topics.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        {(examType || examSchool || year || questionType || topic || q || (showSubjectFilter && subjectFilter)) && (
          <div className="flex items-end sm:col-span-2 lg:col-span-3">
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams();
                if (subjectSlug) {
                  /* subject is locked by the route */
                }
                setSearchParams(next, { replace: true });
              }}
              className="inline-flex min-h-10 items-center rounded border border-line px-4 text-xs font-bold text-brand-800 hover:border-brand-500"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-36 animate-pulse rounded border border-line bg-white" />
          ))}
        </div>
      ) : isError || !data ? (
        <EmptyState icon="wifi-off" title="Could not load past questions" message="Check your connection and try again.">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
          >
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : items.length === 0 ? (
        <EmptyState
          icon="scroll-text"
          title="No past questions match these filters"
          message="Try choosing another exam type, year, question type or clearing the search."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-muted">
            <span>
              Showing page {meta?.page ?? 1} of {meta?.pages ?? 1} · {meta?.total ?? items.length} question
              {(meta?.total ?? items.length) === 1 ? '' : 's'}
              {isFetching ? ' · updating…' : ''}
            </span>
            {(examType || questionType || year || topic) && (
              <span className="text-brand-700">
                Filters: {[examType, year, questionType, topic].filter(Boolean).join(' · ')}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {items.map((item, index) => (
              <QuestionItem
                key={item.id}
                item={item}
                number={(meta ? (meta.page - 1) * meta.limit : 0) + index + 1}
                showSubject={showSubject}
              />
            ))}
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Past questions pagination">
            <button
              type="button"
              disabled={(meta?.page ?? 1) <= 1}
              onClick={() => updateParams({ page: Math.max(1, page - 1) })}
              className="inline-flex h-9 items-center gap-1 rounded border border-line bg-white px-3 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={14} aria-hidden="true" /> Prev
            </button>
            {pageNumbers(meta?.page ?? 1, meta?.pages ?? 1).map((entry, index) =>
              entry === '…' ? (
                <span key={`gap-${index}`} className="px-1 text-xs font-bold text-muted">
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => updateParams({ page: entry })}
                  aria-current={entry === (meta?.page ?? 1) ? 'page' : undefined}
                  className={`h-9 min-w-9 rounded border px-2 text-xs font-extrabold transition ${
                    entry === (meta?.page ?? 1)
                      ? 'border-brand-900 bg-brand-900 text-white'
                      : 'border-line bg-white text-brand-800 hover:border-brand-500'
                  }`}
                >
                  {entry}
                </button>
              ),
            )}
            <button
              type="button"
              disabled={(meta?.page ?? 1) >= (meta?.pages ?? 1)}
              onClick={() => updateParams({ page: Math.min(meta?.pages ?? 1, page + 1) })}
              className="inline-flex h-9 items-center gap-1 rounded border border-line bg-white px-3 text-xs font-bold text-brand-800 hover:border-brand-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next <ChevronRight size={14} aria-hidden="true" />
            </button>
          </nav>
        </>
      )}
    </div>
  );
};
