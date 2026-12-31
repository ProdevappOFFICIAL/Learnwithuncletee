import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, Search } from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import type { PastQuestion } from '../types';
import { EmptyState, PageIntro, PastQuestionCard } from '../components/ElearningBits';

type BodyFilter = 'All' | PastQuestion['examBody'];

const BODY_FILTERS: BodyFilter[] = ['All', 'WAEC', 'JAMB', 'NECO', 'BECE'];

export const PastQuestionsPage = () => {
  const { data: allQuestions = [], isPending, isError, refetch } = useElearnPublic<PastQuestion[]>(
    elearnKeys.pastQuestions,
    '/past-questions',
  );
  const [body, setBody] = useState<BodyFilter>('All');
  const [subject, setSubject] = useState('all');
  const [year, setYear] = useState('all');
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const years = useMemo(
    () => Array.from(new Set(allQuestions.map((item) => item.year))).sort((a, b) => b - a),
    [allQuestions],
  );
  const subjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of allQuestions) {
      if (item.subjectSlug && !map.has(item.subjectSlug)) {
        map.set(item.subjectSlug, item.subjectName || item.subjectSlug);
      }
    }
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [allQuestions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (body !== 'All' && item.examBody !== body) return false;
      if (subject !== 'all' && item.subjectSlug !== subject) return false;
      if (year !== 'all' && String(item.year) !== year) return false;
      if (q && !`${item.question} ${item.topic} ${item.subjectName ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allQuestions, body, subject, year, query]);

  const hasActiveFilters = body !== 'All' || subject !== 'all' || year !== 'all' || query.trim() !== '';

  const reset = () => {
    setBody('All');
    setSubject('all');
    setYear('all');
    setQuery('');
  };

  return (
    <div>
      <PageIntro
        eyebrow="Past questions"
        title="Real exam questions, clear explanations"
        description="Browse WAEC, NECO, JAMB and BECE past questions by subject and year. Reveal the answer only after you have tried it yourself."
      >
        <Link to="/elearning/practice" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700">
          Try timed CBT practice <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </PageIntro>

      <div className="mb-5 space-y-3 rounded-3xl border border-line bg-white p-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by exam body">
          {BODY_FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={body === item}
              onClick={() => setBody(item)}
              className={`min-h-9 rounded-full px-3.5 text-xs font-extrabold transition ${
                body === item ? 'bg-emerald-900 text-white' : 'border border-line bg-white text-muted hover:text-emerald-800'
              }`}
            >
              {item === 'All' ? 'All exams' : item}
            </button>
          ))}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-[1fr_auto_auto]">
          <label className="relative block min-w-0">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search topic or question text…"
              aria-label="Search past questions"
              className="min-h-11 w-full rounded-full border border-line bg-[#f7faf8] pl-10 pr-4 text-base outline-none focus:border-emerald-500 sm:text-sm"
            />
          </label>
          <label className="sr-only" htmlFor="pq-subject">Subject</label>
          <select
            id="pq-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            className="min-h-11 rounded-full border border-line bg-[#f7faf8] px-4 text-xs font-bold text-ink outline-none focus:border-emerald-500"
          >
            <option value="all">All subjects</option>
            {subjects.map((item) => (
              <option key={item.slug} value={item.slug}>{item.name}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="pq-year">Year</label>
          <select
            id="pq-year"
            value={year}
            onChange={(event) => setYear(event.target.value)}
            className="min-h-11 rounded-full border border-line bg-[#f7faf8] px-4 text-xs font-bold text-ink outline-none focus:border-emerald-500"
          >
            <option value="all">All years</option>
            {years.map((item) => (
              <option key={item} value={String(item)}>{item}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-muted">
          Showing <span className="font-extrabold text-ink">{filtered.length}</span> of {allQuestions.length} past questions
        </p>
        {hasActiveFilters && (
          <button type="button" onClick={reset} className="min-h-9 rounded-full border border-line bg-white px-3.5 text-[11px] font-extrabold text-emerald-800 hover:border-emerald-400">
            Clear filters
          </button>
        )}
      </div>

      {isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-44 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState emoji="📡" title="Could not load past questions" message="Check your connection and try again.">
          <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState emoji="📜" title="No past questions match your filters" message="Try a different exam body, subject or year.">
          <button type="button" onClick={reset} className="inline-flex min-h-10 items-center rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
            Reset filters
          </button>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <PastQuestionCard
              key={item.id}
              item={item}
              open={Boolean(openIds[item.id])}
              onToggle={() => setOpenIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
            />
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5">
        <div>
          <p className="text-sm font-extrabold text-ink">Ready to test yourself under exam timing?</p>
          <p className="mt-0.5 text-xs text-muted">Take a timed CBT drill and get instant corrections with explanations.</p>
        </div>
        <Link to="/elearning/practice" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-emerald-900 px-5 text-sm font-extrabold text-white hover:bg-emerald-700">
          Start CBT practice <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};
