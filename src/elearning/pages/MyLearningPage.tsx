import { ElearnLink as Link } from '@/elearning/host';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  LogIn,
  LogOut,
  RotateCcw,
  Target,
  Trophy,
} from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import { ElearnIcon, subjectIconKey } from '../icons';
import type { Lesson, VideoLesson } from '../types';
import { EmptyState, LessonCard, PageIntro, ProgressBar, Ring, SectionTitle, VideoCard } from '../components/ElearningBits';
import { useElearning } from '../state';
import { useElearnLearner } from '../auth/ElearnAuthContext';

const scoreTone = (percent: number) =>
  percent >= 70 ? 'bg-brand-100 text-brand-800' : percent >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800';

export const MyLearningPage = () => {
  const { user, logout } = useElearnLearner();
  const { completedLessons, bookmarks, results, hydrated, syncing } = useElearning();
  const { data: lessons = [], isPending: lessonsPending } = useElearnPublic<Lesson[]>(elearnKeys.lessons, '/lessons');
  const { data: videos = [] } = useElearnPublic<VideoLesson[]>(elearnKeys.videos, '/videos');

  const completedSet = new Set(completedLessons);
  const validCompleted = lessons.filter((lesson) => completedSet.has(lesson.slug));
  const savedLessons = bookmarks
    .filter((item) => !item.startsWith('video:'))
    .map((slug) => lessons.find((lesson) => lesson.slug === slug))
    .filter((lesson): lesson is Lesson => Boolean(lesson));
  const savedVideos = bookmarks
    .filter((item) => item.startsWith('video:'))
    .map((item) => videos.find((video) => video.slug === item.slice(6)))
    .filter((video): video is VideoLesson => Boolean(video));
  const validBookmarks = savedLessons.length + savedVideos.length;

  const recommended = lessons.filter((lesson) => !completedSet.has(lesson.slug)).slice(0, 3);
  const averageScore = results.length
    ? Math.round(results.reduce((sum, item) => sum + item.percent, 0) / results.length)
    : 0;
  const bestScore = results.length ? Math.max(...results.map((item) => item.percent)) : 0;
  const overallPercent = lessons.length ? (validCompleted.length / lessons.length) * 100 : 0;

  return (
    <div>
      <PageIntro
        eyebrow="My Learning"
        title={user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Your learning dashboard'}
        description={
          user
            ? 'Your lessons, bookmarks and CBT results are synced securely with your Elearn student account.'
            : 'Track completed lessons, saved topics and CBT results. Sign in with an Elearn student account to sync across devices.'
        }
      >
        {user ? (
          <>
            <span className="inline-flex items-center gap-2 rounded border border-line bg-white py-1 pl-1 pr-3">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-900 text-[10px] font-extrabold text-lime-accent">
                  {user.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="text-xs font-extrabold text-ink">{user.name}</span>
            </span>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-3.5 text-xs font-extrabold text-rose-700 hover:border-rose-300"
            >
              <LogOut size={13} aria-hidden="true" /> Sign out
            </button>
          </>
        ) : (
          <Link to="/elearning/login" className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700">
            <LogIn size={14} aria-hidden="true" /> Student sign in
          </Link>
        )}
      </PageIntro>

      {user ? (
        <p className="mb-5 flex flex-wrap items-center gap-2 rounded border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs leading-relaxed text-brand-900">
          <span>
            Signed in as <strong>{user.name}</strong> ({user.email}). Progress syncs with the Elearn account.
          </span>
          {syncing && <span className="rounded bg-white px-2 py-0.5 text-[10px] font-extrabold text-brand-700">Syncing…</span>}
        </p>
      ) : (
        <p className="mb-5 rounded border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs leading-relaxed text-brand-900">
          You are browsing as a guest — progress is saved only in this browser. Sign in or create a free <Link to="/elearning/register" className="font-extrabold underline">Elearn student account</Link> to sync across devices, save CBT results and appear on the leaderboard.
        </p>
      )}

      {/* Stats */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded border border-line bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-muted">
                <BookOpen size={12} aria-hidden="true" /> Lessons completed
              </p>
              <p className="mt-1 text-2xl font-extrabold text-ink">
                {validCompleted.length}
                <span className="text-sm font-bold text-muted"> / {lessons.length || '—'}</span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded bg-brand-50 text-brand-700">
              <CheckCircle2 size={18} aria-hidden="true" />
            </span>
          </div>
          <ProgressBar value={overallPercent} className="mt-3" />
          <p className="mt-1.5 text-[10px] font-semibold text-muted">{Math.round(overallPercent)}% of the study library complete</p>
        </div>

        <div className="rounded border border-line bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-muted">
                <Bookmark size={12} aria-hidden="true" /> Saved items
              </p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{validBookmarks}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded bg-amber-50 text-amber-700">
              <Bookmark size={18} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-[10px] font-semibold text-muted">
            {savedLessons.length} lesson{savedLessons.length === 1 ? '' : 's'} · {savedVideos.length} video{savedVideos.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded border border-line bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-muted">
                <ClipboardList size={12} aria-hidden="true" /> CBTs taken
              </p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{results.length}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded bg-sky-50 text-sky-700">
              <Target size={18} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-[10px] font-semibold text-muted">
            {results.length ? `Best score: ${bestScore}% · Average: ${averageScore}%` : 'No attempts yet — try a quick drill.'}
          </p>
        </div>

        <div className="flex items-center gap-4 rounded border border-line bg-white p-4">
          <Ring value={averageScore} size={68} stroke={7} />
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-muted">
              <Trophy size={12} aria-hidden="true" /> Average score
            </p>
            <p className="mt-1 text-sm font-extrabold text-ink">
              {results.length
                ? averageScore >= 70
                  ? 'Excellent work! '
                  : averageScore >= 50
                    ? 'Good — keep practising '
                    : 'Review and retry '
                : 'Start a CBT to see this'}
            </p>
          </div>
        </div>
      </section>

      {/* Recommended next */}
      <section className="mt-9">
        <SectionTitle
          eyebrow="Continue learning"
          title={recommended.length ? 'Recommended next lessons' : lessons.length ? 'You have completed every lesson!' : 'Study library'}
          action={{ label: 'Study library', to: '/elearning/study' }}
        />
        {lessonsPending ? (
          <div className="h-40 animate-pulse rounded border border-line bg-white" />
        ) : recommended.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((lesson) => (
              <LessonCard key={lesson.slug} lesson={lesson} />
            ))}
          </div>
        ) : (
          <div className="rounded border border-brand-200 bg-brand-50/70 p-5 text-sm font-semibold text-brand-900">
            {lessons.length
              ? `Outstanding! You have marked all ${lessons.length} lessons complete. Try a timed CBT to keep your skills sharp.`
              : 'New lessons are being prepared. Check back soon.'}
          </div>
        )}
      </section>

      {/* Completed lessons */}
      <section className="mt-9">
        <SectionTitle eyebrow="Lesson progress" title="Completed lessons" />
        {!hydrated || lessonsPending ? (
          <div className="h-20 animate-pulse rounded border border-line bg-white" />
        ) : validCompleted.length === 0 ? (
          <EmptyState icon="book-open" title="No completed lessons yet" message="Open any lesson and tap “Mark lesson complete” to see it here.">
            <Link to="/elearning/study" className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
              Browse lessons <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </EmptyState>
        ) : (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {validCompleted.map((lesson) => (
              <li key={lesson.slug}>
                <Link to={`/elearning/lessons/${lesson.slug}`} className="group flex items-center gap-3 rounded border border-line bg-white p-3.5 transition hover:border-brand-300">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                    <ElearnIcon name={subjectIconKey(lesson.subjectSlug, lesson.subjectIcon)} size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold text-ink group-hover:text-brand-800">{lesson.title}</span>
                    <span className="mt-0.5 flex items-center gap-2 text-[10px] font-semibold text-muted">
                      {lesson.subjectName || lesson.subjectSlug}
                      <span className="inline-flex items-center gap-1"><Clock size={10} aria-hidden="true" /> {lesson.durationMins} min</span>
                    </span>
                  </span>
                  <CheckCircle2 size={17} className="shrink-0 text-brand-600" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Bookmarks */}
      <section className="mt-9">
        <SectionTitle eyebrow="Saved for later" title="Your bookmarks" />
        {!hydrated || lessonsPending ? (
          <div className="h-20 animate-pulse rounded border border-line bg-white" />
        ) : validBookmarks === 0 ? (
          <EmptyState icon="bookmark" title="Nothing saved yet" message="Tap “Save for later” on any lesson or video lesson and it will appear here." />
        ) : (
          <div className="space-y-6">
            {savedLessons.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {savedLessons.map((lesson) => (
                  <LessonCard key={lesson.slug} lesson={lesson} completed={completedSet.has(lesson.slug)} bookmarked />
                ))}
              </div>
            )}
            {savedVideos.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {savedVideos.map((video) => (
                  <VideoCard key={video.slug} video={video} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* CBT history */}
      <section className="mt-9">
        <SectionTitle eyebrow="Practice history" title="Recent CBT results" action={{ label: 'CBT Simulator', to: '/elearning/cbt' }} />
        {!hydrated ? (
          <div className="h-20 animate-pulse rounded border border-line bg-white" />
        ) : results.length === 0 ? (
          <EmptyState icon="flask-conical" title="No CBT attempts yet" message="Take a timed drill to see your score, corrections and explanations here.">
            <Link to="/elearning/cbt" className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
              Start CBT <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </EmptyState>
        ) : (
          <ul className="overflow-hidden rounded border border-line bg-white">
            {results.slice(0, 8).map((result, index) => (
              <li key={result.id} className={`flex flex-wrap items-center gap-3 px-4 py-3.5 ${index > 0 ? 'border-t border-line' : ''}`}>
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${scoreTone(result.percent)}`}>{result.percent}%</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold text-ink">{result.examTitle}</span>
                  <span className="mt-0.5 block text-[11px] text-muted">{result.score}/{result.total} correct · {result.date}</span>
                </span>
                <Link
                  to={
                    result.mode
                      ? `/elearning/cbt/session/${result.examId}/result`
                      : `/elearning/practice/${result.examId}/result`
                  }
                  state={result}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-3 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
                >
                  View corrections
                </Link>
                {result.mode ? (
                  <Link to="/elearning/cbt" className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-3 text-[11px] font-extrabold text-brand-800 hover:border-brand-400">
                    <RotateCcw size={12} aria-hidden="true" /> New CBT
                  </Link>
                ) : (
                  <Link to={`/elearning/practice/${result.examId}`} className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-3 text-[11px] font-extrabold text-brand-800 hover:border-brand-400">
                    <RotateCcw size={12} aria-hidden="true" /> Retry
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Explore videos */}
      <section className="mt-9">
        <SectionTitle eyebrow="Video lessons" title="Watch and learn" action={{ label: 'All videos', to: '/elearning/videos' }} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {videos.slice(0, 3).map((video) => (
            <VideoCard key={video.slug} video={video} />
          ))}
        </div>
      </section>
    </div>
  );
};
