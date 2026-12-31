import { useState } from 'react';
import { ElearnLink as Link } from '@/elearning/host';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarDays,
  CircleHelp,
  ClipboardList,
  GraduationCap,
  MessageSquare,
  PlayCircle,
  RefreshCw,
  Search,
  Trophy,
} from 'lucide-react';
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
import { ElearningCarousel } from '../components/ElearningCarousel';
import { ElearnIcon, contentIconKey } from '../icons';
import { useElearning } from '../state';

const QUICK_LINKS = [
  { to: '/elearning/practice', label: 'CBT Practice', hint: 'Timed mock exams', icon: GraduationCap },
  { to: '/elearning/study', label: 'Study Notes', hint: 'Lessons by subject', icon: BookOpen },
  { to: '/elearning/videos', label: 'Video Lessons', hint: 'Watch and learn', icon: PlayCircle },
  { to: '/elearning/past-questions', label: 'Past Questions', hint: 'WAEC · NECO · JAMB', icon: ClipboardList },
  { to: '/elearning/questions', label: 'Ask a Question', hint: 'Teachers and AI answer', icon: CircleHelp },
  { to: '/elearning/ai', label: 'AI Study Buddy', hint: 'Explain, quiz, solve', icon: Bot },
];

const ElearningHomePage = () => {
  const [selectedClass, setSelectedClass] = useState('sss2');
  const { completedLessons, results } = useElearning();
  const { data, isPending, isError, refetch } = useElearnPublic<ElearnHomeData>(elearnKeys.home, '/home');

  if (isPending) {
    return (
      <div className="space-y-4">
        <div className="h-72 animate-pulse bg-brand-100/60" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse border border-line bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="border border-dashed border-line bg-white px-6 py-14 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded bg-brand-50 text-brand-700">
          <RefreshCw size={20} aria-hidden="true" />
        </span>
        <p className="mt-3 text-sm font-extrabold text-ink">Elearning content could not load</p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
          We couldn’t reach the Elearn service. Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-500 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
        >
          <RefreshCw size={14} aria-hidden="true" /> Try again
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
    <div className="space-y-8">
      <ElearningCarousel />

      {/* Quick stats */}
      <section className="grid grid-cols-2 divide-line border border-line bg-white sm:grid-cols-4 sm:divide-x">
        {[
          { icon: BookOpen, label: 'Study lessons', value: `${stats.lessons}+` },
          { icon: PlayCircle, label: 'Video lessons', value: String(stats.videos) },
          { icon: GraduationCap, label: 'CBT sets', value: String(stats.practiceSets) },
          { icon: MessageSquare, label: 'Questions answered', value: `${stats.threads}+` },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-center gap-3 px-4 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                <Icon size={19} aria-hidden="true" />
              </span>
              <span>
                <span className="block font-display text-xl font-extrabold leading-none text-ink">
                  {item.value}
                </span>
                <span className="mt-1 block text-[11px] font-semibold text-muted">{item.label}</span>
              </span>
            </div>
          );
        })}
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-10">
          {/* Quick links */}
          <section aria-label="Quick links">
            <SectionTitle eyebrow="Start here" title="What do you want to do?" />
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-center gap-3 border border-line bg-white p-4 transition hover:border-brand-500"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700 transition group-hover:bg-brand-500 group-hover:text-white">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-extrabold text-ink group-hover:text-brand-700">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">{item.hint}</span>
                    </span>
                    <ArrowRight size={15} className="shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand-700" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Subjects by class */}
          <section>
            <SectionTitle
              eyebrow="Study library"
              title="Pick your class and start learning"
              subtitle="Notes, worked examples and practice links curated for each class."
              action={{ label: 'All subjects', to: '/elearning/study' }}
            />
            <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Select class">
              {classes.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  role="tab"
                  aria-selected={selectedClass === item.slug}
                  onClick={() => setSelectedClass(item.slug)}
                  className={`min-h-10 rounded px-4 py-2 text-xs font-bold transition ${
                    selectedClass === item.slug
                      ? 'bg-brand-900 text-white'
                      : 'border border-line bg-white text-muted hover:border-brand-500 hover:text-brand-700'
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(classSubjects.length ? classSubjects : subjects).slice(0, 6).map((subject) => (
                <SubjectCard key={subject.slug} subject={subject} />
              ))}
            </div>
          </section>

          {/* Lessons */}
          <section>
            <SectionTitle
              eyebrow="Recommended for you"
              title="Continue learning"
              subtitle="Popular lessons pupils are studying this week."
              action={{ label: 'Open study library', to: '/elearning/study' }}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {lessons.map((lesson) => (
                <LessonCard key={lesson.slug} lesson={lesson} completed={completedLessons.includes(lesson.slug)} />
              ))}
            </div>
          </section>

          {/* Videos + practice */}
          <section>
            <SectionTitle
              eyebrow="Video lessons"
              title="Watch a topic explained"
              action={{ label: 'All videos', to: '/elearning/videos' }}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {videos.map((video) => (
                <VideoCard key={video.slug} video={video} />
              ))}
            </div>
          </section>

          <section>
            <SectionTitle
              eyebrow="Practice centre"
              title="Test yourself under timers"
              action={{ label: 'All practice sets', to: '/elearning/practice' }}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {practiceExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          </section>

          {/* Q&A */}
          <section>
            <SectionTitle
              eyebrow="Ask & Answer"
              title="Recent questions from pupils"
              action={{ label: 'Ask a question', to: '/elearning/questions' }}
            />
            <div className="space-y-3">
              {qaThreads.map((thread) => (
                <QaCard key={thread.slug} thread={thread} />
              ))}
            </div>
          </section>

          {/* News */}
          <section>
            <SectionTitle
              eyebrow="Study tips & news"
              title="Learn smarter"
              action={{ label: 'All articles', to: '/elearning/news' }}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              {articles.map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
            </div>
          </section>
        </div>

        {/* Right rail (MySchool-style upcoming events + progress + leaderboard) */}
        <aside className="space-y-4">
          <section className="border border-line bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-sm font-extrabold text-ink">Your progress</p>
              <Link to="/elearning/me" className="text-[11px] font-bold text-brand-700 underline underline-offset-4 hover:text-brand-500">
                My Learning
              </Link>
            </div>
            <div className="mt-3 flex items-center gap-4">
              <Ring value={averageScore} size={64} stroke={6} />
              <div className="min-w-0 text-xs">
                <p className="font-extrabold text-ink">
                  {results.length ? 'Keep it up!' : 'Ready to begin?'}
                </p>
                <p className="mt-1 leading-relaxed text-muted">
                  {results.length
                    ? `${results.length} CBT${results.length > 1 ? 's' : ''} attempted · ${completedLessons.length} lessons completed`
                    : 'Try a quick CBT drill or mark a lesson complete to start tracking progress.'}
                </p>
              </div>
            </div>
            {nextExam && (
              <div className="mt-4 flex items-center gap-3 border-t border-line pt-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                  <ElearnIcon name={contentIconKey(nextExam.icon, 'calendar-days')} size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-ink">{nextExam.title}</p>
                  <p className="text-[10px] font-semibold text-muted">{nextExam.date} · {nextExam.daysLeft} days to go</p>
                </div>
              </div>
            )}
          </section>

          <section className="border border-line bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <p className="inline-flex items-center gap-2 font-display text-sm font-extrabold text-ink">
                <CalendarDays size={16} className="text-brand-700" aria-hidden="true" /> Upcoming Events
              </p>
              <Link to="/elearning/practice" className="text-[11px] font-bold text-brand-700 underline underline-offset-4 hover:text-brand-500">
                Practise
              </Link>
            </div>
            {upcomingExams.length === 0 ? (
              <p className="px-4 py-4 text-xs text-muted">No upcoming events yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {upcomingExams.map((exam) => (
                  <li key={exam.id} className="flex items-start gap-3 px-4 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                      <ElearnIcon name={contentIconKey(exam.icon, 'calendar-days')} size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-brand-600">{exam.body}</p>
                      <p className="mt-0.5 text-xs font-extrabold leading-snug text-ink">{exam.title}</p>
                      <p className="mt-1 text-[10px] font-semibold text-muted">{exam.date} · {exam.daysLeft} days left</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border border-line bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 font-display text-sm font-extrabold text-ink">
                <Trophy size={16} className="text-brand-700" aria-hidden="true" /> Top learners
              </p>
              <Link to="/elearning/leaderboard" className="text-[11px] font-bold text-brand-700 underline underline-offset-4 hover:text-brand-500">
                Full board
              </Link>
            </div>
            <div className="mt-3">
              <LeaderboardTable entries={leaderboard.slice(0, 5)} compact />
            </div>
          </section>

          <section className="border border-brand-200 bg-brand-50 p-4">
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-brand-700">
              <Bot size={15} aria-hidden="true" /> AI Study Buddy
            </p>
            <h2 className="mt-2 font-display text-lg font-extrabold leading-snug text-ink">
              Stuck on a topic? Ask LearnwithuncleteeAI.
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Get step-by-step explanations, quiz yourself, or ask for a study plan — built to help you understand, not just copy.
            </p>
            <Link
              to="/elearning/ai"
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded bg-brand-500 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
            >
              <Bot size={15} aria-hidden="true" /> Chat with AI Study Buddy
            </Link>
          </section>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
            <Search size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
            Use the search bar above to find lessons, videos, past questions and answers.
          </p>
        </aside>
      </div>
    </div>
  );
};

export default ElearningHomePage;
