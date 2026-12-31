import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ElearnLink as Link } from '@/elearning/host';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Bot,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Download,
  FileText,
  PlayCircle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import { ElearnIcon, subjectIconKey } from '../icons';
import type { ElearningSubject, ElearnLessonDetail, ElearnSubjectDetail, Lesson } from '../types';
import {
  EmptyState,
  LessonCard,
  PageIntro,
  Pill,
  SectionTitle,
  VideoCard,
} from '../components/ElearningBits';
import { PastQuestionsBrowser } from '../components/PastQuestionsBrowser';
import { useElearning } from '../state';

const LoadingCards = () => (
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className="h-36 animate-pulse rounded border border-line bg-white" />
    ))}
  </div>
);

const StudySubjectCard = ({ subject }: { subject: ElearningSubject }) => {
  const hrefBase = `/elearning/study/${subject.slug}`;
  return (
    <article className="flex h-full flex-col border border-line bg-white transition hover:border-brand-400">
      <div className="flex items-start gap-3 p-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
          <ElearnIcon name={subjectIconKey(subject.slug, subject.icon)} size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-extrabold leading-snug text-ink">{subject.name}</h2>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{subject.description}</p>
        </div>
      </div>
      <div className="mt-auto grid grid-cols-3 divide-x divide-line border-t border-line text-center text-[10px] font-bold uppercase tracking-wide text-muted">
        <span className="px-2 py-2">{subject.lessonCount ?? 0} lessons</span>
        <span className="px-2 py-2">{subject.videoCount ?? 0} videos</span>
        <span className="px-2 py-2">{subject.questionCount ?? 0} questions</span>
      </div>
      <div className="grid gap-2 border-t border-line p-3 sm:grid-cols-3">
        <Link
          to={`${hrefBase}/syllabus`}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded bg-brand-900 px-3 text-[11px] font-extrabold text-white transition hover:bg-brand-700"
        >
          <FileText size={13} aria-hidden="true" /> Syllabus
        </Link>
        <Link
          to={`${hrefBase}/past-questions`}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded border border-brand-300 bg-brand-50 px-3 text-[11px] font-extrabold text-brand-800 transition hover:border-brand-500"
        >
          <Search size={13} aria-hidden="true" /> Past Questions
        </Link>
        <Link
          to={`${hrefBase}/videos`}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded border border-line bg-white px-3 text-[11px] font-extrabold text-brand-800 transition hover:border-brand-500"
        >
          <PlayCircle size={13} aria-hidden="true" /> Tutorial Videos
        </Link>
      </div>
    </article>
  );
};

export const StudyLibraryPage = () => {
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const { data: allSubjects = [], isPending, isError, refetch } = useElearnPublic<ElearningSubject[]>(
    elearnKeys.subjects,
    '/subjects',
  );

  const subjects = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase();
    return allSubjects.filter(
      (subject) => !q || `${subject.name} ${subject.description} ${subject.slug}`.toLowerCase().includes(q),
    );
  }, [allSubjects, appliedQuery]);

  return (
    <div>
      <PageIntro
        eyebrow="Study library"
        title="Study by subject"
        description="Choose a subject to open its syllabus, tutorial videos and past questions from JAMB, WAEC, NECO and more."
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setAppliedQuery(searchInput);
        }}
        role="search"
        className="mb-5 flex flex-col gap-2 border border-line bg-white p-4 sm:flex-row sm:items-center"
      >
        <label className="relative block min-w-0 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search subjects, e.g. Mathematics, Biology…"
            aria-label="Search subjects"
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

      {isPending ? (
        <LoadingCards />
      ) : isError ? (
        <EmptyState icon="wifi-off" title="Could not load the study library" message="Check your connection and try again.">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
          >
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : subjects.length === 0 ? (
        <EmptyState
          icon="book-open"
          title="No subjects match your search"
          message="Try a different keyword or clear the search to see all subjects."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => (
            <StudySubjectCard key={subject.slug} subject={subject} />
          ))}
        </div>
      )}
    </div>
  );
};

const SubjectHero = ({
  subject,
  lessonCount,
  videoCount,
  pastQuestionsCount,
  active,
}: {
  subject: ElearningSubject;
  lessonCount: number;
  videoCount: number;
  pastQuestionsCount: number;
  active: 'syllabus' | 'past-questions' | 'videos';
}) => {
  const base = `/elearning/study/${subject.slug}`;
  const tabs: Array<{ key: typeof active; label: string; to: string; icon: React.ReactNode }> = [
    { key: 'syllabus', label: 'Syllabus', to: `${base}/syllabus`, icon: <FileText size={14} aria-hidden="true" /> },
    {
      key: 'past-questions',
      label: `Past Questions (${pastQuestionsCount})`,
      to: `${base}/past-questions`,
      icon: <Search size={14} aria-hidden="true" />,
    },
    { key: 'videos', label: `Tutorial Videos (${videoCount})`, to: `${base}/videos`, icon: <PlayCircle size={14} aria-hidden="true" /> },
  ];
  return (
    <>
      <Link
        to="/elearning/study"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900"
      >
        <ArrowLeft size={14} aria-hidden="true" /> Study library
      </Link>
      <section className={`relative overflow-hidden rounded bg-gradient-to-br ${subject.gradient} p-6 text-white sm:p-8`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/75">Elearning subject</p>
            <h1 className="mt-2 flex items-center gap-3 font-display text-2xl font-extrabold sm:text-3xl">
              <ElearnIcon name={subjectIconKey(subject.slug, subject.icon)} size={28} /> {subject.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/85">{subject.description}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-extrabold">
              <span className="rounded bg-white/15 px-2.5 py-1">
                {lessonCount} lesson{lessonCount === 1 ? '' : 's'}
              </span>
              <span className="rounded bg-white/15 px-2.5 py-1">
                {videoCount} video{videoCount === 1 ? '' : 's'}
              </span>
              <span className="rounded bg-white/15 px-2.5 py-1">
                {pastQuestionsCount} past question{pastQuestionsCount === 1 ? '' : 's'}
              </span>
            </div>
          </div>
          <Link
            to={`/elearning/cbt?subject=${subject.slug}`}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded bg-white px-4 text-xs font-extrabold text-brand-900 hover:bg-brand-50"
          >
            Practise CBT <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <nav className="mt-4 flex flex-wrap gap-2" aria-label={`${subject.name} sections`}>
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            to={tab.to}
            aria-current={active === tab.key ? 'page' : undefined}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded px-4 text-xs font-extrabold transition ${
              active === tab.key
                ? 'bg-brand-900 text-white'
                : 'border border-line bg-white text-brand-800 hover:border-brand-500'
            }`}
          >
            {tab.icon} {tab.label}
          </Link>
        ))}
      </nav>
    </>
  );
};

const useSubjectDetail = (subjectSlug?: string) =>
  useElearnPublic<ElearnSubjectDetail>(
    elearnKeys.subject(subjectSlug ?? ''),
    subjectSlug ? `/subjects/${encodeURIComponent(subjectSlug)}` : null,
  );

const SubjectLoading = () => (
  <div className="space-y-4">
    <div className="h-48 animate-pulse rounded bg-brand-100/60" />
    <LoadingCards />
  </div>
);

const SubjectError = ({ refetch }: { refetch: () => void }) => (
  <EmptyState icon="search" title="Subject not found" message="This subject is not in the Elearning library yet.">
    <button
      type="button"
      onClick={() => refetch()}
      className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-4 text-xs font-extrabold text-brand-800"
    >
      <RefreshCw size={13} aria-hidden="true" /> Retry
    </button>
    <Link
      to="/elearning/study"
      className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
    >
      Back to study library
    </Link>
  </EmptyState>
);

export const SubjectSyllabusPage = () => {
  const { subjectSlug } = useParams<{ subjectSlug: string }>();
  const { completedLessons, bookmarks } = useElearning();
  const { data, isPending, isError, refetch } = useSubjectDetail(subjectSlug);

  if (isPending) return <SubjectLoading />;
  if (isError || !data) return <SubjectError refetch={refetch} />;

  const { subject, lessons, videos, pastQuestionsCount } = data;
  const grouped = new Map<string, Lesson[]>();
  for (const lesson of lessons) {
    const unit = lesson.unit || 'General';
    const list = grouped.get(unit) ?? [];
    list.push(lesson);
    grouped.set(unit, list);
  }

  return (
    <div>
      <SubjectHero
        subject={subject}
        lessonCount={lessons.length}
        videoCount={videos.length}
        pastQuestionsCount={pastQuestionsCount}
        active="syllabus"
      />
      {lessons.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon="pen-line"
            title="No syllabus lessons yet"
            message="Study notes for this subject are being prepared. Check back soon or explore tutorial videos."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {[...grouped.entries()].map(([unit, unitLessons]) => (
            <section key={unit}>
              <SectionTitle eyebrow="Syllabus" title={unit} />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {unitLessons.map((lesson) => (
                  <LessonCard
                    key={lesson.slug}
                    lesson={lesson}
                    completed={completedLessons.includes(lesson.slug)}
                    bookmarked={bookmarks.includes(lesson.slug)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link
          to={`/elearning/study/${subject.slug}/past-questions`}
          className="group flex items-center justify-between gap-3 rounded border border-line bg-white p-4 transition hover:border-brand-400"
        >
          <span>
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Past questions</span>
            <span className="mt-1 block text-sm font-extrabold text-ink group-hover:text-brand-800">
              Practise {pastQuestionsCount} {subject.name} past questions
            </span>
            <span className="mt-1 block text-xs text-muted">Filter by exam type, year, question type and topic.</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-brand-700" aria-hidden="true" />
        </Link>
        <Link
          to={`/elearning/study/${subject.slug}/videos`}
          className="group flex items-center justify-between gap-3 rounded border border-line bg-white p-4 transition hover:border-brand-400"
        >
          <span>
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Tutorial videos</span>
            <span className="mt-1 block text-sm font-extrabold text-ink group-hover:text-brand-800">
              Watch {subject.name} video lessons
            </span>
            <span className="mt-1 block text-xs text-muted">Short topic explanations with worked examples.</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-brand-700" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
};

/** `/study/:subjectSlug` also lands on the syllabus. */
export const SubjectPage = SubjectSyllabusPage;

export const SubjectVideosPage = () => {
  const { subjectSlug } = useParams<{ subjectSlug: string }>();
  const { data, isPending, isError, refetch } = useSubjectDetail(subjectSlug);

  if (isPending) return <SubjectLoading />;
  if (isError || !data) return <SubjectError refetch={refetch} />;
  const { subject, lessons, videos, pastQuestionsCount } = data;

  return (
    <div>
      <SubjectHero
        subject={subject}
        lessonCount={lessons.length}
        videoCount={videos.length}
        pastQuestionsCount={pastQuestionsCount}
        active="videos"
      />
      <div className="mt-6">
        {videos.length === 0 ? (
          <EmptyState
            icon="video"
            title="No tutorial videos yet"
            message="Video lessons for this subject are being prepared. Explore the syllabus or past questions in the meantime."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <VideoCard key={video.slug} video={video} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const SubjectPastQuestionsPage = () => {
  const { subjectSlug } = useParams<{ subjectSlug: string }>();
  const { data, isPending, isError, refetch } = useSubjectDetail(subjectSlug);

  if (isPending) return <SubjectLoading />;
  if (isError || !data) return <SubjectError refetch={refetch} />;
  const { subject, lessons, videos, pastQuestionsCount } = data;

  return (
    <div>
      <SubjectHero
        subject={subject}
        lessonCount={lessons.length}
        videoCount={videos.length}
        pastQuestionsCount={pastQuestionsCount}
        active="past-questions"
      />
      <div className="mt-6">
        <PastQuestionsBrowser subjectSlug={subject.slug} />
      </div>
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
          <div className="h-44 animate-pulse rounded border border-line bg-white" />
          <div className="h-72 animate-pulse rounded border border-line bg-white" />
        </div>
        <div className="h-40 animate-pulse rounded border border-line bg-white" />
      </div>
    );
  }

  if (isError || !lesson) {
    return (
      <EmptyState icon="file-text" title="Lesson not found" message="This lesson may have been moved or unpublished.">
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-4 text-xs font-extrabold text-brand-800"
        >
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
        <Link
          to="/elearning/study"
          className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
        >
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
        <Link to="/elearning/study" className="hover:text-brand-800">Study</Link>
        <span>/</span>
        <Link to={`/elearning/study/${lesson.subjectSlug}/syllabus`} className="hover:text-brand-800">
          {lesson.subjectName || lesson.subjectSlug}
        </Link>
        <span>/</span>
        <span className="truncate text-ink">{lesson.title}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0">
          <header className="rounded border border-line bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="emerald">{lesson.subjectName ?? 'Lesson'}</Pill>
              {lesson.unit && <Pill tone="slate">{lesson.unit}</Pill>}
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
                <Clock size={12} aria-hidden="true" /> {lesson.durationMins} min read
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight text-ink sm:text-3xl">{lesson.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{lesson.summary}</p>
          </header>

          <div className="mt-4 space-y-4">
            {lesson.objectives.length > 0 && (
              <section className="rounded border border-brand-100 bg-brand-50/60 p-4 sm:p-5">
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-800">What you will learn</h2>
                <ul className="mt-2.5 space-y-1.5">
                  {lesson.objectives.map((objective) => (
                    <li key={objective} className="flex items-start gap-2 text-sm text-ink">
                      <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
                      <span>{objective}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded border border-line bg-white p-5 sm:p-7">
              <h2 className="font-display text-lg font-extrabold text-ink">Lesson notes</h2>
              <div className="mt-3 space-y-4">
                {lesson.content.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex} className="text-sm leading-7 text-ink/90">{paragraph}</p>
                ))}
              </div>
              {lesson.keyPoints.length > 0 && (
                <div className="mt-6 rounded border border-amber-200 bg-amber-50/70 p-4">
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
              <section className="rounded border border-line bg-white p-5">
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-800">Downloads & resources</h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {lesson.resources.map((resource) => (
                    <span
                      key={resource.label}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-3.5 text-xs font-bold text-brand-800"
                    >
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
              <Link
                to={`/elearning/lessons/${previous.slug}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-3.5 text-xs font-bold text-ink hover:border-brand-400"
              >
                <ArrowLeft size={14} aria-hidden="true" /> Previous lesson
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                to={`/elearning/lessons/${next.slug}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700"
              >
                Next lesson <ArrowRight size={14} aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to={`/elearning/study/${lesson.subjectSlug}/syllabus`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700"
              >
                Back to subject <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
          </div>
        </article>

        <aside className="space-y-3 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded border border-line bg-white p-4">
            <button
              type="button"
              onClick={() => toggleLesson(lesson.slug)}
              className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded text-xs font-extrabold transition ${
                completed ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-300' : 'bg-brand-900 text-white hover:bg-brand-700'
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
              className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded border border-line bg-white text-xs font-bold text-brand-800 hover:border-brand-400"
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
            className="block rounded border border-brand-200 bg-brand-50/70 p-4 transition hover:border-brand-400"
          >
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-800">
              <Bot size={12} aria-hidden="true" /> Ask AI Study Buddy
            </p>
            <p className="mt-1 text-sm font-extrabold text-ink">Need a simpler explanation?</p>
            <p className="mt-1 text-xs text-muted">Ask LearnwithuncleteeAI to break this lesson down or quiz you on it.</p>
          </Link>

          <Link
            to={`/elearning/study/${lesson.subjectSlug}/past-questions`}
            className="block rounded border border-line bg-white p-4 transition hover:border-brand-300"
          >
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-800">
              <PlayCircle size={12} aria-hidden="true" /> Past questions
            </p>
            <p className="mt-1 text-sm font-extrabold text-ink">Practise {lesson.subjectName || 'this subject'} past questions</p>
            <p className="mt-1 text-xs text-muted">Filter by exam type, year, question type and topic.</p>
          </Link>
        </aside>
      </div>
    </div>
  );
};
