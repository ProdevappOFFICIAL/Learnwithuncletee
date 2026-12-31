import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Bot, RefreshCw, Search } from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import type { ElearningSearchResults, ElearningSubject, ElearnBootstrap } from '../types';
import {
  ArticleCard,
  EmptyState,
  LessonCard,
  PageIntro,
  PastQuestionCard,
  QaCard,
  SectionTitle,
  SubjectCard,
  VideoCard,
} from '../components/ElearningBits';

const SUGGESTIONS = ['algebra', 'photosynthesis', 'JAMB', 'osmosis', 'chemical equation'];
const EMPTY_RESULTS: ElearningSearchResults = {
  subjects: [],
  lessons: [],
  videos: [],
  pastQuestions: [],
  threads: [],
  articles: [],
};

export const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = (searchParams.get('q') ?? '').trim();
  const [input, setInput] = useState(qParam);
  const [openPast, setOpenPast] = useState<Record<string, boolean>>({});

  const { data: results = EMPTY_RESULTS, isPending, isFetching, isError, refetch } = useElearnPublic<ElearningSearchResults>(
    elearnKeys.search(qParam),
    qParam ? '/search' : null,
  );
  const { data: subjects = [] } = useElearnPublic<ElearningSubject[]>(elearnKeys.subjects, '/subjects');
  const { data: bootstrap } = useElearnPublic<ElearnBootstrap>(elearnKeys.bootstrap, '/bootstrap');

  useEffect(() => {
    setInput(qParam);
    setOpenPast({});
  }, [qParam]);

  const total =
    results.subjects.length +
    results.lessons.length +
    results.videos.length +
    results.pastQuestions.length +
    results.threads.length +
    results.articles.length;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = input.trim();
    if (value) setSearchParams({ q: value });
    else setSearchParams({});
  };

  const runSuggestion = (value: string) => {
    setInput(value);
    setSearchParams({ q: value });
  };

  const popularSubjects = useMemo(() => subjects.slice(0, 6), [subjects]);

  return (
    <div>
      <PageIntro
        eyebrow="Search"
        title="Find anything in Elearning"
        description="Search across subjects, study notes, video lessons, past questions, Q&A threads and study guides."
      />

      <form onSubmit={submit} className="mb-4 flex flex-col gap-2 sm:flex-row" role="search">
        <label className="relative block min-w-0 flex-1">
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="What do you want to learn today?"
            aria-label="Search Elearning"
            autoFocus
            className="min-h-12 w-full rounded-full border border-line bg-white pl-11 pr-4 text-base outline-none focus:border-emerald-500"
          />
        </label>
        <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-emerald-900 px-6 text-sm font-extrabold text-white hover:bg-emerald-700">
          Search
        </button>
      </form>

      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">Try</span>
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => runSuggestion(suggestion)}
            className={`min-h-8 rounded-full px-3 text-[11px] font-extrabold transition ${
              qParam.toLowerCase() === suggestion.toLowerCase()
                ? 'bg-emerald-100 text-emerald-900'
                : 'border border-line bg-white text-muted hover:border-emerald-300 hover:text-emerald-800'
            }`}
          >
            {suggestion}
          </button>
        ))}
      </div>

      {!qParam ? (
        <div className="space-y-9">
          <section>
            <SectionTitle eyebrow="Browse" title="Popular subjects" action={{ label: 'All subjects', to: '/elearning/study' }} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {popularSubjects.map((subject) => (
                <SubjectCard key={subject.slug} subject={subject} />
              ))}
            </div>
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            <Link to="/elearning/practice" className="group rounded-2xl border border-line bg-white p-4 transition hover:border-emerald-300">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Practice</p>
              <p className="mt-1 text-sm font-extrabold text-ink group-hover:text-emerald-800">Timed CBT drills</p>
              <p className="mt-1 text-xs text-muted">JAMB, WAEC, NECO & BECE style questions.</p>
            </Link>
            <Link to="/elearning/past-questions" className="group rounded-2xl border border-line bg-white p-4 transition hover:border-emerald-300">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Past questions</p>
              <p className="mt-1 text-sm font-extrabold text-ink group-hover:text-emerald-800">Real exam questions</p>
              <p className="mt-1 text-xs text-muted">With worked answers and explanations.</p>
            </Link>
            <Link to="/elearning/questions" className="group rounded-2xl border border-line bg-white p-4 transition hover:border-emerald-300">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Ask & Answer</p>
              <p className="mt-1 text-sm font-extrabold text-ink group-hover:text-emerald-800">Questions from pupils</p>
              <p className="mt-1 text-xs text-muted">Answered by teachers and the AI Study Buddy.</p>
            </Link>
          </section>
        </div>
      ) : isPending && isFetching ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState emoji="📡" title="Search is unavailable right now" message="We couldn’t reach the Elearn service. Check your connection and try again.">
          <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : total === 0 ? (
        <EmptyState
          emoji="🔍"
          title={`No results for “${qParam}”`}
          message="Check your spelling or try a simpler keyword. You can also ask the AI Study Buddy or post your question to the community."
        >
          <Link to={`/elearning/ai?q=${encodeURIComponent(qParam)}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
            <Bot size={14} aria-hidden="true" /> Ask AI Study Buddy
          </Link>
          <Link to="/elearning/questions/ask" className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 text-xs font-extrabold text-emerald-800">
            Ask the community
          </Link>
        </EmptyState>
      ) : (
        <div className="space-y-9">
          <p className="text-xs font-semibold text-muted">
            <span className="font-extrabold text-ink">{total}</span> result{total === 1 ? '' : 's'} for “<span className="font-extrabold text-ink">{qParam}</span>”
          </p>

          {results.subjects.length > 0 && (
            <section>
              <SectionTitle eyebrow="Subjects" title={`${results.subjects.length} subject${results.subjects.length === 1 ? '' : 's'}`} />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.subjects.map((subject) => (
                  <SubjectCard key={subject.slug} subject={subject} />
                ))}
              </div>
            </section>
          )}

          {results.lessons.length > 0 && (
            <section>
              <SectionTitle eyebrow="Study notes" title={`${results.lessons.length} lesson${results.lessons.length === 1 ? '' : 's'}`} />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.lessons.map((lesson) => (
                  <LessonCard key={lesson.slug} lesson={lesson} />
                ))}
              </div>
            </section>
          )}

          {results.videos.length > 0 && (
            <section>
              <SectionTitle eyebrow="Video lessons" title={`${results.videos.length} video${results.videos.length === 1 ? '' : 's'}`} />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {results.videos.map((video) => (
                  <VideoCard key={video.slug} video={video} />
                ))}
              </div>
            </section>
          )}

          {results.pastQuestions.length > 0 && (
            <section>
              <SectionTitle eyebrow="Past questions" title={`${results.pastQuestions.length} question${results.pastQuestions.length === 1 ? '' : 's'}`} action={{ label: 'Browse all', to: '/elearning/past-questions' }} />
              <div className="space-y-3">
                {results.pastQuestions.map((item) => (
                  <PastQuestionCard
                    key={item.id}
                    item={item}
                    open={Boolean(openPast[item.id])}
                    onToggle={() => setOpenPast((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                  />
                ))}
              </div>
            </section>
          )}

          {results.threads.length > 0 && (
            <section>
              <SectionTitle eyebrow="Ask & Answer" title={`${results.threads.length} question${results.threads.length === 1 ? '' : 's'} from pupils`} action={{ label: 'All questions', to: '/elearning/questions' }} />
              <div className="space-y-3">
                {results.threads.map((thread) => (
                  <QaCard key={thread.slug} thread={thread} />
                ))}
              </div>
            </section>
          )}

          {results.articles.length > 0 && (
            <section>
              <SectionTitle eyebrow="Study tips & news" title={`${results.articles.length} article${results.articles.length === 1 ? '' : 's'}`} />
              <div className="grid gap-4 sm:grid-cols-3">
                {results.articles.map((article) => (
                  <ArticleCard key={article.slug} article={article} />
                ))}
              </div>
            </section>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5">
            <div>
              <p className="text-sm font-extrabold text-ink">Didn’t find what you need?</p>
              <p className="mt-0.5 text-xs text-muted">Ask the AI Study Buddy for a tailored explanation.</p>
            </div>
            <Link to={`/elearning/ai?q=${encodeURIComponent(qParam)}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700">
              <Bot size={14} aria-hidden="true" /> Ask AI about “{qParam.slice(0, 24)}{qParam.length > 24 ? '…' : ''}” <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {bootstrap && (
        <p className="mt-10 text-center text-[10px] text-muted">
          {bootstrap.counts.subjects} subjects · {bootstrap.counts.lessons} lessons · {bootstrap.counts.videos} videos · {bootstrap.counts.pastQuestions} past questions · {bootstrap.counts.threads} answered questions · {bootstrap.counts.articles} articles
        </p>
      )}
    </div>
  );
};
