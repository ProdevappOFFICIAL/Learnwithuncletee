import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  FileText,
  PlayCircle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { elearnKeys, formatClassSlug, useElearnPublic } from '../api';
import type { ElearnBootstrap, ElearnLessonDetail, ElearnSubjectDetail, Lesson } from '../types';
import {
  EmptyState,
  LessonCard,
  PageIntro,
  Pill,
  SectionTitle,
  SubjectCard,
  VideoCard,
} from '../components/ElearningBits';
import { useElearning } from '../state';

const LoadingCards = () => (
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
    ))}
  </div>
);

export const StudyLibraryPage = () => {
  const { completedLessons, bookmarks } = useElearning();
  const [classFilter, setClassFilter] = useState('all');
  const [query, setQuery] = useState('');
  const { data: bootstrap, isPending, isError, refetch } = useElearnPublic<ElearnBootstrap>(
    elearnKeys.bootstrap,
    '/bootstrap',
  );
  const { data: lessonsData = [] } = useElearnPublic<Lesson[]>(elearnKeys.lessons, '/lessons');
  const classes = bootstrap?.classes ?? [];
  const allSubjects = bootstrap?.subjects ?? [];

  const subjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSubjects.filter((subject) => {
      if (classFilter !== 'all' && !subject.classSlugs.includes(classFilter)) return false;
      if (q && !`${subject.name} ${subject.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allSubjects, classFilter, query]);

  const continueLessons = useMemo(
    () =>
      lessonsData
        .filter((lesson) => completedLessons.includes(lesson.slug) || bookmarks.includes(lesson.slug))
        .slice(0, 3),
    [lessonsData, completedLessons, bookmarks],
  );

  return (
    <div>
      <PageIntro
        eyebrow="Study library"
        title="Study notes by class & subject"
        description="Pick a subject to explore well-structured lessons, key points, worksheets and quick practice links."
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block min-w-0 flex-1">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search subjects, e.g. Mathematics, Biology…"
            aria-label="Search subjects"
            className="min-h-11 w-full rounded-full border border-line bg-white pl-10 pr-4 text-base outline-none focus:border-emerald-500 sm:text-sm"
          />
        </label>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setClassFilter('all')}
            className={`min-h-10 shrink-0 rounded-full px-4 text-xs font-extrabold transition ${
              classFilter === 'all' ? 'bg-emerald-900 text-white' : 'border border-line bg-white text-muted hover:text-emerald-800'
            }`}
          >
            All classes
          </button>
          {classes.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => setClassFilter(item.slug)}
              className={`min-h-10 shrink-0 rounded-full px-4 text-xs font-extrabold transition ${
                classFilter === item.slug ? 'bg-emerald-900 text-white' : 'border border-line bg-white text-muted hover:text-emerald-800'
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      {isPending ? (
        <LoadingCards />
      ) : isError || !bootstrap ? (
        <EmptyState emoji="📡" title="Could not load the study library" message="Check your connection and try again.">
          <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : subjects.length === 0 ? (
        <EmptyState emoji="📚" title="No subjects match your search" message="Try another class or a different keyword." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <SubjectCard key={subject.slug} subject={subject} />
          ))}
        </div>
      )}

      {continueLessons.length > 0 && (
        <section className="mt-10">
          <SectionTitle eyebrow="Pick up where you left off" title="Your saved & completed lessons" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {continueLessons.map((lesson) => (
              <LessonCard
                key={lesson.slug}
                lesson={lesson}
                completed={completedLessons.includes(lesson.slug)}
                bookmarked={bookmarks.includes(lesson.slug)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export const SubjectPage = () => {
  const { subjectSlug } = useParams<{ subjectSlug: string }>();
  const { completedLessons, bookmarks } = useElearning();
  const [classFilter, setClassFilter] = useState('all');
  const { data, isPending, isError, refetch } = useElearnPublic<ElearnSubjectDetail>(
    elearnKeys.subject(subjectSlug ?? ''),
    subjectSlug ? `/subjects/${encodeURIComponent(subjectSlug)}` : null,
  );

  if (isPending) {
    return (
      <div className="space-y-4">
        <div className="h-48 animate-pulse rounded-3xl bg-emerald-950/10" />
        <LoadingCards />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState emoji="🔎" title="Subject not found" message="This subject is not in the Elearning library yet.">
        <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-extrabold text-emerald-800">
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
        <Link to="/elearning/study" className="inline-flex min-h-10 items-center rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
          Back to study library
        </Link>
      </EmptyState>
    );
  }

  const { subject, videos, pastQuestionsCount } = data;
  const lessons = data.lessons.filter(
    (lesson) => classFilter === 'all' || lesson.classSlugs.includes(classFilter),
  );

  return (
    <div>
      <Link to="/elearning/study" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950">
        <ArrowLeft size={14} aria-hidden="true" /> Study library
      </Link>

      <section className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${subject.gradient} p-6 text-white sm:p-8`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/75">Elearning subject</p>
            <h1 className="mt-2 flex items-center gap-3 font-display text-2xl font-extrabold sm:text-3xl">
              <span aria-hidden="true">{subject.emoji}</span> {subject.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/85">{subject.description}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-extrabold">
              <span className="rounded-full bg-white/15 px-2.5 py-1">{data.lessons.length} lesson{data.lessons.length === 1 ? '' : 's'}</span>
              <span className="rounded-full bg-white/15 px-2.5 py-1">{videos.length} video{videos.length === 1 ? '' : 's'}</span>
              <span className="rounded-full bg-white/15 px-2.5 py-1">{subject.classSlugs.map(formatClassSlug).join(' · ')}</span>
            </div>
          </div>
          <Link to="/elearning/practice" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-xs font-extrabold text-emerald-900 hover:bg-lime-100">
            Practice this subject <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setClassFilter('all')}
          className={`min-h-9 rounded-full px-3.5 text-xs font-extrabold ${
            classFilter === 'all' ? 'bg-emerald-900 text-white' : 'border border-line bg-white text-muted hover:text-emerald-800'
          }`}
        >
          All classes
        </button>
        {subject.classSlugs.map((slug) => (
          <button
            key={slug}
            type="button"
            onClick={() => setClassFilter(slug)}
            className={`min-h-9 rounded-full px-3.5 text-xs font-extrabold ${
              classFilter === slug ? 'bg-emerald-900 text-white' : 'border border-line bg-white text-muted hover:text-emerald-800'
            }`}
          >
            {formatClassSlug(slug)}
          </button>
        ))}
      </div>

      <section className="mt-6">
        <SectionTitle eyebrow="Lessons" title={`${subject.name} study notes`} />
        {lessons.length === 0 ? (
          <EmptyState emoji="📝" title="No lessons for this class yet" message="More notes are being prepared. Check another class or ask your teacher." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lessons.map((lesson) => (
              <LessonCard
                key={lesson.slug}
                lesson={lesson}
                completed={completedLessons.includes(lesson.slug)}
                bookmarked={bookmarks.includes(lesson.slug)}
              />
            ))}
          </div>
        )}
      </section>

      {videos.length > 0 && (
        <section className="mt-9">
          <SectionTitle eyebrow="Watch" title={`${subject.name} video lessons`} action={{ label: 'All videos', to: '/elearning/videos' }} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <VideoCard key={video.slug} video={video} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-9 grid gap-3 sm:grid-cols-2">
        <Link to="/elearning/past-questions" className="group rounded-2xl border border-line bg-white p-4 transition hover:border-emerald-300">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Past questions</p>
          <p className="mt-1 text-sm font-extrabold text-ink group-hover:text-emerald-800">
            Practise {pastQuestionsCount}+ {subject.name} past questions
          </p>
          <p className="mt-1 text-xs text-muted">WAEC, NECO, JAMB and BECE style — with explanations.</p>
        </Link>
        <Link
          to={`/elearning/ai?q=${encodeURIComponent(`Explain ${subject.name} topics I should focus on for my class`)}`}
          className="group rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 transition hover:border-emerald-400"
        >
          <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800">
            <Bot size={12} aria-hidden="true" /> AI Study Buddy
          </p>
          <p className="mt-1 text-sm font-extrabold text-ink">Ask AI to explain {subject.name} simply</p>
          <p className="mt-1 text-xs text-muted">Step-by-step help, quizzes and examples any time.</p>
        </Link>
      </section>
    </div>
  );
};

export const LessonPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { completedLessons, bookmarks, toggleLesson, toggleBookmark } = useElearning();
  const { data: lesson, isPending, isError, refetch } = useElearnPublic<ElearnLessonDetail>(
    elearnKeys.lesson(slug ?? ''),
    slug ? `/lessons/${encodeURIComponent(slug)}` : null,
  );

  if (isPending) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-3xl border border-line bg-white" />
          <div className="h-72 animate-pulse rounded-3xl border border-line bg-white" />
        </div>
        <div className="h-40 animate-pulse rounded-2xl border border-line bg-white" />
      </div>
    );
  }

  if (isError || !lesson) {
    return (
      <EmptyState emoji="📄" title="Lesson not found" message="This lesson may have been moved or unpublished.">
        <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-extrabold text-emerald-800">
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
        <Link to="/elearning/study" className="inline-flex min-h-10 items-center rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
          Back to study library
        </Link>
      </EmptyState>
    );
  }

  const completed = completedLessons.includes(lesson.slug);
  const bookmarked = bookmarks.includes(lesson.slug);
  const previous = lesson.prevLesson;
  const next = lesson.nextLesson;

  return (
    <div>
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted" aria-label="Breadcrumb">
        <Link to="/elearning/study" className="hover:text-emerald-800">Study</Link>
        <span>/</span>
        <Link to={`/elearning/study/${lesson.subjectSlug}`} className="hover:text-emerald-800">
          {lesson.subjectName || lesson.subjectSlug}
        </Link>
        <span>/</span>
        <span className="truncate text-ink">{lesson.title}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0">
          <header className="rounded-3xl border border-line bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="emerald">{lesson.subjectName ?? 'Lesson'}</Pill>
              {lesson.classSlugs.map((classSlug) => (
                <Pill key={classSlug} tone="slate">{formatClassSlug(classSlug)}</Pill>
              ))}
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
                <Clock size={12} aria-hidden="true" /> {lesson.durationMins} min read
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight text-ink sm:text-3xl">{lesson.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{lesson.summary}</p>
            <p className="mt-3 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">{lesson.unit}</p>
          </header>

          <div className="mt-4 space-y-4">
            {lesson.objectives.length > 0 && (
              <section className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 sm:p-5">
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-800">What you will learn</h2>
                <ul className="mt-2.5 space-y-1.5">
                  {lesson.objectives.map((objective) => (
                    <li key={objective} className="flex items-start gap-2 text-sm text-ink">
                      <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>{objective}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
              <h2 className="font-display text-lg font-extrabold text-ink">Lesson notes</h2>
              <div className="mt-3 space-y-4">
                {lesson.content.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex} className="text-sm leading-7 text-ink/90">{paragraph}</p>
                ))}
              </div>
              {lesson.keyPoints.length > 0 && (
                <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-amber-800">Key points to remember</h3>
                  <ul className="mt-2 space-y-1.5">
                    {lesson.keyPoints.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-sm text-amber-950">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {lesson.resources.length > 0 && (
              <section className="rounded-2xl border border-line bg-white p-5">
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-800">Downloads & resources</h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {lesson.resources.map((resource) => (
                    <span key={resource.label} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-bold text-emerald-800">
                      {resource.type === 'pdf' ? <FileText size={14} aria-hidden="true" /> : <Download size={14} aria-hidden="true" />}
                      {resource.label}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-muted">Resource downloads arrive with the connected Elearning library.</p>
              </section>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            {previous ? (
              <Link to={`/elearning/lessons/${previous.slug}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-bold text-ink hover:border-emerald-400">
                <ArrowLeft size={14} aria-hidden="true" /> Previous lesson
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link to={`/elearning/lessons/${next.slug}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700">
                Next lesson <ArrowRight size={14} aria-hidden="true" />
              </Link>
            ) : (
              <Link to={`/elearning/study/${lesson.subjectSlug}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700">
                Back to subject <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
          </div>
        </article>

        <aside className="space-y-3 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border border-line bg-white p-4">
            <button
              type="button"
              onClick={() => toggleLesson(lesson.slug)}
              className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-xs font-extrabold transition ${
                completed ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300' : 'bg-emerald-900 text-white hover:bg-emerald-700'
              }`}
            >
              {completed ? (
                <><CheckCircle2 size={15} aria-hidden="true" /> Completed — tap to undo</>
              ) : (
                <><Circle size={15} aria-hidden="true" /> Mark lesson complete</>
              )}
            </button>
            <button
              type="button"
              onClick={() => toggleBookmark(lesson.slug)}
              className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-line bg-white text-xs font-bold text-emerald-800 hover:border-emerald-400"
            >
              {bookmarked ? (
                <><BookmarkCheck size={15} aria-hidden="true" /> Saved to bookmarks</>
              ) : (
                <><Bookmark size={15} aria-hidden="true" /> Save for later</>
              )}
            </button>
          </div>

          <Link
            to={`/elearning/ai?q=${encodeURIComponent(`Please explain "${lesson.title}" in simple terms with an example.`)}`}
            className="block rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 transition hover:border-emerald-400"
          >
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800"><Bot size={12} aria-hidden="true" /> Ask AI Study Buddy</p>
            <p className="mt-1 text-sm font-extrabold text-ink">Need a simpler explanation?</p>
            <p className="mt-1 text-xs text-muted">Ask LearnwithuncleteeAI to break this lesson down or quiz you on it.</p>
          </Link>

          <Link to="/elearning/practice" className="block rounded-2xl border border-line bg-white p-4 transition hover:border-emerald-300">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800"><PlayCircle size={12} aria-hidden="true" /> Practice</p>
            <p className="mt-1 text-sm font-extrabold text-ink">Test yourself on this topic</p>
            <p className="mt-1 text-xs text-muted">Timed CBT questions with instant explanations.</p>
          </Link>
        </aside>
      </div>
    </div>
  );
};
