import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CircleHelp,
  ClipboardList,
  GraduationCap,
  PlayCircle,
  RefreshCw,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import { useState } from 'react';
import { elearnKeys, useElearnPublic } from '../api';
import type { ElearnHomeData } from '../types';
import {
  ArticleCard,
  ExamCard,
  LeaderboardTable,
  LessonCard,
  QaCard,
  Ring,
  SectionTitle,
  SubjectCard,
  VideoCard,
} from '../components/ElearningBits';
import { useElearning } from '../state';

const QUICK_LINKS = [
  { to: '/elearning/practice', label: 'CBT Practice', hint: 'Timed mock exams', icon: GraduationCap, tone: 'bg-emerald-600' },
  { to: '/elearning/study', label: 'Study Notes', hint: 'Lessons by subject', icon: BookOpen, tone: 'bg-sky-600' },
  { to: '/elearning/videos', label: 'Video Lessons', hint: 'Watch & learn', icon: PlayCircle, tone: 'bg-violet-600' },
  { to: '/elearning/past-questions', label: 'Past Questions', hint: 'WAEC · NECO · JAMB', icon: ClipboardList, tone: 'bg-amber-600' },
  { to: '/elearning/questions', label: 'Ask a Question', hint: 'Teachers & AI answer', icon: CircleHelp, tone: 'bg-rose-600' },
  { to: '/elearning/ai', label: 'AI Study Buddy', hint: 'Explain, quiz, solve', icon: Bot, tone: 'bg-emerald-900' },
];

const ElearningHomePage = () => {
  const [selectedClass, setSelectedClass] = useState('sss2');
  const { completedLessons, results } = useElearning();
  const { data, isPending, isError, refetch } = useElearnPublic<ElearnHomeData>(elearnKeys.home, '/home');

  if (isPending) {
    return (
      <div className="space-y-4">
        <div className="h-72 animate-pulse rounded-3xl bg-emerald-950/10" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center">
        <p className="text-3xl" aria-hidden="true">📡</p>
        <p className="mt-2 text-sm font-extrabold text-ink">Elearning content could not load</p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
          We couldn’t reach the Elearn service. Check your connection and try again.
        </p>
        <button type="button" onClick={() => refetch()} className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700">
          <RefreshCw size={13} aria-hidden="true" /> Try again
        </button>
      </div>
    );
  }

  const { classes, subjects, lessons, videos, practiceExams, upcomingExams, qaThreads, leaderboard, articles, stats } = data;
  const classSubjects = subjects.filter((subject) => subject.classSlugs.includes(selectedClass));
  const averageScore = results.length
    ? Math.round(results.reduce((sum, item) => sum + item.percent, 0) / results.length)
    : 0;
  const nextExam = upcomingExams[0];

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-emerald-950 px-5 py-8 text-white sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 15%, rgba(183,227,107,.32), transparent 40%), radial-gradient(circle at 10% 90%, rgba(16,185,129,.35), transparent 45%)',
          }}
        />
        <div className="relative grid gap-8 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-lime-300/30 bg-lime-300/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-lime-200">
              <Sparkles size={12} aria-hidden="true" /> Learnwithuncletee Elearning
            </p>
            <h1 className="mt-4 max-w-xl font-display text-3xl font-extrabold leading-tight sm:text-4xl lg:text-[2.6rem]">
              Learn it. Practise it. <span className="text-lime-300">Pass it.</span>
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-emerald-50/80">
              Study notes, video lessons, CBT practice, past questions and AI study help — all in one
              place for JSS and SSS pupils.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link to="/elearning/practice" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime-300 px-5 text-sm font-extrabold text-emerald-950 transition hover:bg-white">
                <Target size={16} aria-hidden="true" /> Start CBT practice
              </Link>
              <Link to="/elearning/study" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-sm font-bold text-white transition hover:bg-white/10">
                Browse subjects <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[11px] font-semibold text-emerald-100/70">
              <span>📚 {stats.lessons}+ lessons</span>
              <span>🎬 {stats.videos} video lessons</span>
              <span>🧪 {stats.practiceSets} CBT sets</span>
              <span>❓ {stats.threads}+ answered questions</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-lime-200">Your progress</p>
              <div className="mt-2 flex items-center gap-4">
                <Ring value={averageScore} size={64} stroke={6} />
                <div className="min-w-0 text-xs">
                  <p className="font-extrabold text-white">{results.length ? 'Keep it up! 🎉' : 'Ready to begin?'}</p>
                  <p className="mt-1 leading-relaxed text-emerald-50/75">
                    {results.length
                      ? `${results.length} CBT${results.length > 1 ? 's' : ''} attempted · ${completedLessons.length} lessons completed`
                      : 'Try a quick CBT drill or mark a lesson complete to start tracking progress.'}
                  </p>
                </div>
              </div>
            </div>
            {nextExam && (
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-lime-200">Next exam</p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="text-2xl" aria-hidden="true">{nextExam.emoji}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-white">{nextExam.title}</p>
                    <p className="text-[11px] font-semibold text-emerald-50/70">{nextExam.date} · {nextExam.daysLeft} days to go</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Quick links */}
      <section aria-label="Quick links">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.to} to={item.to} className="group rounded-2xl border border-line bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-emerald-300">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${item.tone}`}>
                  <Icon size={17} aria-hidden="true" />
                </span>
                <span className="mt-2.5 block text-sm font-extrabold leading-tight text-ink group-hover:text-emerald-800">{item.label}</span>
                <span className="mt-0.5 block text-[10px] font-semibold text-muted">{item.hint}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Subjects by class */}
      <section>
        <SectionTitle eyebrow="Study library" title="Pick your class and start learning" subtitle="Notes, worked examples and practice links curated for each class." action={{ label: 'All subjects', to: '/elearning/study' }} />
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Select class">
          {classes.map((item) => (
            <button
              key={item.slug}
              type="button"
              role="tab"
              aria-selected={selectedClass === item.slug}
              onClick={() => setSelectedClass(item.slug)}
              className={`min-h-9 rounded-full px-4 text-xs font-extrabold transition ${
                selectedClass === item.slug
                  ? 'bg-emerald-900 text-white'
                  : 'border border-line bg-white text-muted hover:border-emerald-300 hover:text-emerald-800'
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(classSubjects.length ? classSubjects : subjects).slice(0, 6).map((subject) => (
            <SubjectCard key={subject.slug} subject={subject} />
          ))}
        </div>
      </section>

      {/* Continue learning */}
      <section>
        <SectionTitle eyebrow="Recommended for you" title="Continue learning" subtitle="Popular lessons pupils are studying this week." action={{ label: 'Open study library', to: '/elearning/study' }} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {lessons.map((lesson) => (
            <LessonCard key={lesson.slug} lesson={lesson} completed={completedLessons.includes(lesson.slug)} />
          ))}
        </div>
      </section>

      {/* Videos + practice */}
      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <SectionTitle eyebrow="Video lessons" title="Watch a topic explained" action={{ label: 'All videos', to: '/elearning/videos' }} />
          <div className="grid gap-3 sm:grid-cols-2">
            {videos.map((video) => (
              <VideoCard key={video.slug} video={video} />
            ))}
          </div>
        </section>
        <section>
          <SectionTitle eyebrow="Practice centre" title="Test yourself under timers" action={{ label: 'All practice sets', to: '/elearning/practice' }} />
          <div className="grid gap-3 sm:grid-cols-2">
            {practiceExams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        </section>
      </div>

      {/* Upcoming exams */}
      {upcomingExams.length > 0 && (
        <section>
          <SectionTitle eyebrow="Countdown" title="Upcoming examinations & milestones" />
          <div className="grid gap-3 sm:grid-cols-3">
            {upcomingExams.map((exam) => (
              <div key={exam.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl">{exam.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-ink">{exam.title}</p>
                  <p className="text-[11px] font-semibold text-muted">{exam.body} · {exam.date}</p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">{exam.daysLeft}d</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Q&A + leaderboard */}
      <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
        <section>
          <SectionTitle eyebrow="Ask & Answer" title="Recent questions from pupils" action={{ label: 'Ask a question', to: '/elearning/questions' }} />
          <div className="space-y-3">
            {qaThreads.map((thread) => (
              <QaCard key={thread.slug} thread={thread} />
            ))}
          </div>
        </section>
        <section>
          <SectionTitle eyebrow="Leaderboard" title="Top learners this week" action={{ label: 'Full board', to: '/elearning/leaderboard' }} />
          <LeaderboardTable entries={leaderboard.slice(0, 5)} compact />
        </section>
      </div>

      {/* News */}
      <section>
        <SectionTitle eyebrow="Study tips & news" title="Learn smarter" action={{ label: 'All articles', to: '/elearning/news' }} />
        <div className="grid gap-4 sm:grid-cols-3">
          {articles.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      </section>

      {/* AI banner */}
      <section className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-lime-50 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-800">
              <Bot size={13} aria-hidden="true" /> AI Study Buddy
            </p>
            <h2 className="mt-2 font-display text-xl font-extrabold text-ink sm:text-2xl">Stuck on a topic? Ask LearnwithuncleteeAI.</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Get step-by-step explanations, quiz yourself, or upload a photo of a homework question
              for hints — built to help you understand, not just copy.
            </p>
          </div>
          <Link to="/elearning/ai" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-900 px-5 text-sm font-extrabold text-white hover:bg-emerald-700">
            <Bot size={16} aria-hidden="true" /> Chat with AI Study Buddy
          </Link>
        </div>
      </section>

      <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-[11px] text-muted">
        <Search size={12} aria-hidden="true" /> Use the search bar above to find lessons, videos, past questions and answers.
      </p>
    </div>
  );
};

export default ElearningHomePage;
