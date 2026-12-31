import { ElearnLink as Link } from '@/elearning/host';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarDays,
  GraduationCap,
  MessageSquare,
  PlayCircle,
  RefreshCw,
  Search,
  Trophy,
} from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import type { ElearnHomeData, ExamType } from '../types';
import {
  ArticleCard,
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

const SIMULATOR_IMAGES: Record<string, string> = {
  jamb: '/elearn/cbt/jamb.png',
  waec: '/elearn/cbt/waec.png',
  neco: '/elearn/cbt/neco.png',
};

const simulatorImage = (slug: string) => SIMULATOR_IMAGES[slug] ?? '/elearn/cbt/custom.png';

const SimulatorCard = ({
  to,
  title,
  description,
  image,
  imageAlt,
  badge,
}: {
  to: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  badge?: string;
}) => (
  <Link
    to={to}
    className="group flex items-center gap-4 border border-line bg-white p-4 transition hover:border-brand-500 hover:shadow-[0_10px_30px_-18px_rgba(5,46,26,0.45)]"
  >
    <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-line bg-cream p-1.5">
      <img src={image} alt={imageAlt} className="h-full w-full object-contain" loading="lazy" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-display text-base font-extrabold leading-snug text-ink group-hover:text-brand-700">
          {title}
        </span>
        {badge && (
          <span className="rounded bg-brand-50 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-brand-700">
            {badge}
          </span>
        )}
      </span>
      <span className="mt-1 block text-xs leading-relaxed text-muted">{description}</span>
      <span className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded bg-brand-900 px-3.5 text-xs font-bold text-white transition group-hover:bg-brand-700">
        Start practice <ArrowRight size={13} aria-hidden="true" />
      </span>
    </span>
  </Link>
);

const presetDescription = (type: ExamType) => {
  if (type.slug === 'jamb') {
    return 'Practice JAMB CBT with English Language compulsory, fixed timing and real UTME-style questions.';
  }
  const count = type.simulatorConfig?.questionsPerSubject;
  const mins = type.simulatorConfig?.durationMins;
  const detail = count && mins ? ` Fixed ${count} questions per subject in ${mins} minutes.` : '';
  return `Practice ${type.name} CBT with real past-question format and standard exam instructions.${detail}`;
};

const ElearningHomePage = () => {
  const { completedLessons, results } = useElearning();
  const { data, isPending, isError, refetch } = useElearnPublic<ElearnHomeData>(elearnKeys.home, '/home');

  if (isPending) {
    return (
      <div className="space-y-4">
        <div className="h-72 animate-pulse bg-brand-100/60" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse border border-line bg-white" />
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

  const {
    examTypes = [],
    subjects,
    lessons,
    videos,
    upcomingExams,
    qaThreads,
    leaderboard,
    articles,
    stats,
  } = data;
  const homeExamTypes = examTypes.filter((type) => type.isActive !== false && type.showOnHome !== false);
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
          { icon: GraduationCap, label: 'Exam questions', value: String(stats.questions ?? 0) },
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
          {/* CBT simulator cards */}
          <section aria-label="CBT simulators">
            <SectionTitle
              eyebrow="CBT Simulators"
              title="Practice like it’s exam day"
              subtitle="Set up a custom CBT or take a fixed JAMB, WAEC, NECO or other exam simulator with official-style instructions."
            />
            <div className="grid gap-3 md:grid-cols-2">
              <SimulatorCard
                to="/elearning/cbt"
                title="CBT Simulator"
                description="Create and set up a CBT environment to practise any subject, time and question mix."
                image="/elearn/cbt/custom.png"
                imageAlt="Custom CBT simulator"
                badge="Custom"
              />
              {homeExamTypes.map((type) => (
                <SimulatorCard
                  key={type.id}
                  to={`/elearning/cbt/${type.slug}`}
                  title={`${type.name} CBT Simulator`}
                  description={presetDescription(type)}
                  image={simulatorImage(type.slug)}
                  imageAlt={`${type.name} CBT simulator`}
                  badge={type.name}
                />
              ))}
            </div>
          </section>

          {/* Subjects */}
          <section>
            <SectionTitle
              eyebrow="Study library"
              title="Pick a subject and start learning"
              subtitle="Syllabus notes, tutorial videos and past questions organised by exam type, year and topic."
              action={{ label: 'All subjects', to: '/elearning/study' }}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {subjects.slice(0, 6).map((subject) => (
                <SubjectCard key={subject.slug} subject={subject} />
              ))}
            </div>
          </section>

          {/* Lessons */}
          <section>
            <SectionTitle
              eyebrow="Recommended for you"
              title="Continue learning"
              subtitle="Popular lessons candidates are studying this week."
              action={{ label: 'Open study library', to: '/elearning/study' }}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {lessons.map((lesson) => (
                <LessonCard key={lesson.slug} lesson={lesson} completed={completedLessons.includes(lesson.slug)} />
              ))}
            </div>
          </section>

          {/* Videos */}
          <section>
            <SectionTitle
              eyebrow="Tutorial videos"
              title="Watch a topic explained"
              action={{ label: 'All videos', to: '/elearning/videos' }}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {videos.map((video) => (
                <VideoCard key={video.slug} video={video} />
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

        {/* Right rail */}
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
              <Link to="/elearning/cbt" className="text-[11px] font-bold text-brand-700 underline underline-offset-4 hover:text-brand-500">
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
