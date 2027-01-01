import { ElearnLink as Link } from '@/elearning/host';
import {
  ArrowRight,
  BookmarkCheck,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  FileQuestion,
  Flame,
  MessageSquare,
  PlayCircle,
  ThumbsUp,
  Timer,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  ElearningArticle,
  ElearningSubject,
  LeaderboardEntry,
  Lesson,
  PastQuestion,
  PracticeExam,
  QaThread,
  VideoLesson,
} from '../types';
import {
  ElearnIcon,
  contentIconKey,
  leaderboardIconKey,
  subjectIconKey,
} from '../icons';
import { parseVideoUrl } from '../videoEmbed';
import { RichText } from './RichText';
import { CorrectAnswerSummary, SharedContentPanel } from './QuestionDisplay';
import { formatLabel, getQuestionFormat, isAutoQuestion, isCorrectOption } from '../questionUtils';

export const SectionTitle = ({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: { label: string; to: string };
}) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      {eyebrow && (
        <p className="text-[11px] font-bold uppercase tracking-widest text-brand-700">{eyebrow}</p>
      )}
      <h2 className="mt-1 font-display text-2xl font-extrabold text-ink sm:text-3xl">{title}</h2>
      {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{subtitle}</p>}
    </div>
    {action && (
      <Link
        to={action.to}
        className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-brand-700 underline underline-offset-4 hover:text-brand-500"
      >
        {action.label} <ArrowRight size={14} aria-hidden="true" />
      </Link>
    )}
  </div>
);

export const Pill = ({
  children,
  tone = 'emerald',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'emerald' | 'amber' | 'sky' | 'rose' | 'violet' | 'slate';
  className?: string;
}) => {
  const tones: Record<string, string> = {
    emerald: 'border-brand-200 bg-brand-50 text-brand-800',
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
    sky: 'border-sky-200 bg-sky-50 text-sky-800',
    rose: 'border-rose-200 bg-rose-50 text-rose-800',
    violet: 'border-violet-200 bg-violet-50 text-violet-800',
    slate: 'border-line bg-cream text-muted',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const ProgressBar = ({
  value,
  tone = 'bg-brand-500',
  className = '',
}: {
  value: number;
  tone?: string;
  className?: string;
}) => (
  <div className={`h-2 overflow-hidden rounded-full bg-brand-50 ${className}`}>
    <div
      className={`h-full rounded-full ${tone} transition-[width] duration-700`}
      style={{ width: `${Math.max(0, Math.min(100, Math.round(value)))}%` }}
    />
  </div>
);

export const Ring = ({
  value,
  size = 72,
  stroke = 7,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
}) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#d4f0dd" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#0b6b3a"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (clamped / 100) * circumference}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
        <span className="font-display text-sm font-extrabold text-ink">
          {label ?? `${Math.round(clamped)}%`}
        </span>
      </span>
    </div>
  );
};

export const PageIntro = ({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0 max-w-2xl">
      <p className="inline-flex items-center border-l-2 border-brand-500 pl-3 text-xs font-bold uppercase tracking-widest text-brand-700">
        {eyebrow}
      </p>
      <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
        {title}
      </h1>
      {description && <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{description}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export const SubjectCard = ({ subject }: { subject: ElearningSubject }) => (
  <Link
    to={`/elearning/study/${subject.slug}`}
    className="group flex items-start gap-3 border border-line bg-white p-4 transition hover:border-brand-500"
  >
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
      <ElearnIcon name={subjectIconKey(subject.slug, subject.icon)} size={21} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-extrabold text-ink group-hover:text-brand-700">
        {subject.name}
      </span>
      <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">
        {subject.description}
      </span>
      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-brand-700">
        {typeof subject.lessonCount === 'number'
          ? `${subject.lessonCount} lessons · ${subject.questionCount ?? 0} past questions`
          : 'Open subject'}{' '}
        <ChevronRight size={12} aria-hidden="true" />
      </span>
    </span>
  </Link>
);

export const LessonCard = ({
  lesson,
  completed,
  bookmarked,
}: {
  lesson: Lesson;
  completed?: boolean;
  bookmarked?: boolean;
}) => (
  <Link
    to={`/elearning/lessons/${lesson.slug}`}
    className="group flex h-full flex-col border border-line bg-white p-4 transition hover:border-brand-500"
  >
    <div className="flex items-center justify-between gap-2">
      <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-700">
        <ElearnIcon name={subjectIconKey(lesson.subjectSlug, lesson.subjectIcon)} size={14} />
        <span className="truncate">{lesson.subjectName ?? 'Lesson'}</span>
      </span>
      {completed && <CheckCircle2 size={15} className="shrink-0 text-brand-600" aria-label="Completed" />}
    </div>
    <h3 className="mt-2 line-clamp-2 font-display text-base font-extrabold leading-snug text-ink group-hover:text-brand-700">
      {lesson.title}
    </h3>
    <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{lesson.summary}</p>
    <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-muted">
      <span className="inline-flex items-center gap-1">
        <Clock size={11} aria-hidden="true" /> {lesson.durationMins} min
      </span>
      {lesson.unit && <span className="rounded bg-cream px-1.5 py-0.5">{lesson.unit}</span>}
      {bookmarked && (
        <span className="ml-auto inline-flex items-center gap-1 text-brand-700">
          <BookmarkCheck size={12} aria-hidden="true" /> Saved
        </span>
      )}
    </div>
  </Link>
);

export const VideoCard = ({ video, progress }: { video: VideoLesson; progress?: number }) => (
  <Link
    to={`/elearning/videos/${video.slug}`}
    className="group flex h-full flex-col overflow-hidden border border-line bg-white transition hover:border-brand-500"
  >
    <div className={`relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br ${video.gradient}`}>
      {parseVideoUrl(video.videoUrl)?.thumbnailUrl && (
        <img
          src={parseVideoUrl(video.videoUrl)?.thumbnailUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
      )}
      {!parseVideoUrl(video.videoUrl)?.thumbnailUrl && (
        <ElearnIcon
          name={contentIconKey(video.icon ?? video.subjectIcon, video.subjectIcon ? subjectIconKey(video.subjectSlug, video.subjectIcon) : 'video')}
          size={40}
          strokeWidth={1.6}
          className="text-white"
        />
      )}
      <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/15">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-brand-800 transition group-hover:scale-110">
          <PlayCircle size={22} aria-hidden="true" />
        </span>
      </span>
      <span className="absolute bottom-2 right-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white">
        {video.durationMins}:00
      </span>
      {typeof progress === 'number' && progress > 0 && (
        <span className="absolute bottom-0 left-0 h-1 bg-lime-accent" style={{ width: `${progress}%` }} />
      )}
    </div>
    <div className="flex flex-1 flex-col p-3.5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-brand-700">
        {video.subjectName ?? 'Video lesson'}
      </p>
      <h3 className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-ink group-hover:text-brand-700">
        {video.title}
      </h3>
      <p className="mt-2 flex items-center gap-2 text-[10px] font-semibold text-muted">
        <Eye size={11} aria-hidden="true" /> {video.views.toLocaleString()} views
      </p>
    </div>
  </Link>
);

const bodyTone: Record<PracticeExam['body'], string> = {
  JAMB: 'bg-brand-700',
  WAEC: 'bg-sky-700',
  NECO: 'bg-violet-700',
  BECE: 'bg-amber-700',
  School: 'bg-rose-700',
};

export const ExamCard = ({ exam }: { exam: PracticeExam }) => (
  <Link
    to={`/elearning/practice/${exam.id}`}
    className="group flex h-full flex-col border border-line bg-white p-4 transition hover:border-brand-500"
  >
    <div className="flex items-center justify-between gap-2">
      <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white ${bodyTone[exam.body]}`}>
        {exam.body}
      </span>
      <span className="text-[10px] font-bold uppercase tracking-wide text-muted">{exam.difficulty}</span>
    </div>
    <h3 className="mt-2.5 font-display text-base font-extrabold leading-snug text-ink group-hover:text-brand-700">
      {exam.title}
    </h3>
    <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{exam.description}</p>
    <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] font-semibold text-muted">
      <span className="inline-flex items-center gap-1">
        <FileQuestion size={11} aria-hidden="true" /> {exam.questionCount ?? exam.questionIds.length} questions
      </span>
      <span className="inline-flex items-center gap-1">
        <Timer size={11} aria-hidden="true" /> {exam.durationMins} min
      </span>
      <span className="ml-auto inline-flex items-center gap-1">
        <Users size={11} aria-hidden="true" /> {exam.attempts.toLocaleString()}
      </span>
    </div>
    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-700">
      Start practice <ArrowRight size={13} aria-hidden="true" />
    </span>
  </Link>
);

export const ArticleCard = ({ article }: { article: ElearningArticle }) => (
  <Link
    to={`/elearning/news/${article.slug}`}
    className="group flex h-full flex-col overflow-hidden border border-line bg-white transition hover:border-brand-500"
  >
    <div className={`relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br ${article.gradient}`}>
      {article.coverUrl ? (
        <img src={article.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      ) : (
        <ElearnIcon name={contentIconKey(article.icon, 'newspaper')} size={32} strokeWidth={1.6} className="text-white" />
      )}
    </div>
    <div className="flex flex-1 flex-col p-4">
      <div className="flex flex-wrap items-center gap-x-2 text-[10px] font-bold uppercase tracking-wide text-brand-700">
        {article.category}
        <span className="font-semibold normal-case tracking-normal text-muted">
          · {article.date} · {article.readMins} min read
        </span>
      </div>
      <h3 className="mt-1.5 line-clamp-2 font-display text-base font-extrabold leading-snug text-ink group-hover:text-brand-700">
        {article.title}
      </h3>
      <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{article.excerpt}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-700">
        Read guide <ArrowRight size={13} aria-hidden="true" />
      </span>
    </div>
  </Link>
);

export const PastQuestionCard = ({
  item,
  open,
  onToggle,
}: {
  item: PastQuestion;
  open: boolean;
  onToggle: () => void;
}) => (
  (() => {
    const format = getQuestionFormat(item);
    const auto = isAutoQuestion(item);
    const topics = (item.topics ?? []).map((topic) => topic.name).filter(Boolean);
    const topicLabel = topics.length ? topics.join(' · ') : item.topic;
    return (
      <article className="border border-line bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="emerald">{item.examTypeName || item.examTypeSlug}</Pill>
          {item.year && <Pill tone="slate">{item.year}</Pill>}
          {item.questionType && <Pill tone={auto ? 'sky' : 'amber'}>{item.questionFormatLabel || formatLabel(format)}</Pill>}
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
            <ElearnIcon name={subjectIconKey(item.subjectSlug, item.subjectIcon)} size={13} />
            {item.subjectName ?? item.subjectSlug}
          </span>
          {topicLabel && <span className="ml-auto text-right text-[10px] font-semibold text-muted">{topicLabel}</span>}
        </div>
        {item.sharedContent && (
          <div className="mt-2.5">
            <SharedContentPanel shared={item.sharedContent} />
          </div>
        )}
        <RichText content={item.question} className="mt-2.5 text-sm font-semibold leading-relaxed text-ink" />
        {item.diagramUrl && (
          <img
            src={item.diagramUrl}
            alt={`Diagram for question on ${topicLabel || item.subjectName || 'this topic'}`}
            className="mt-3 max-h-64 w-auto max-w-full rounded border border-line bg-white object-contain"
          />
        )}
        {format !== 'FILL_BLANK' && item.options.length > 0 && (
          <ol className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
            {item.options.map((option, index) => {
              const isAnswer = open && isCorrectOption(item, index);
              return (
                <li
                  key={`${index}-${option}`}
                  className={`flex items-start gap-2 rounded border px-2.5 py-1.5 text-xs ${
                    isAnswer
                      ? 'border-brand-300 bg-brand-50 font-bold text-brand-900'
                      : 'border-line bg-cream/40 text-ink'
                  }`}
                >
                  <span className="font-extrabold">{String.fromCharCode(65 + index)}.</span>
                  <RichText content={option} className="min-w-0 flex-1 text-xs leading-relaxed" />
                  {isAnswer && <CheckCircle2 size={13} className="ml-auto shrink-0 text-brand-600" aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggle}
            className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-3 text-xs font-bold text-brand-800 hover:border-brand-500"
          >
            {open ? 'Hide answer' : auto ? 'Show answer & explanation' : 'Show model answer & guide'}
          </button>
        </div>
        {open && (
          <div className="mt-2.5 space-y-2 border border-brand-200 bg-brand-50 px-3 py-2 text-xs leading-relaxed text-brand-900">
            {auto ? (
              <>
                <CorrectAnswerSummary question={item} />
                {item.explanation && <RichText content={item.explanation} className="text-xs leading-relaxed text-brand-900" />}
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
              </>
            )}
          </div>
        )}
      </article>
    );
  })()
);

export const QaCard = ({ thread }: { thread: QaThread }) => (
  <Link
    to={`/elearning/questions/${thread.slug}`}
    className="group block border border-line bg-white p-4 transition hover:border-brand-500"
  >
    <div className="flex flex-wrap items-center gap-2">
      <Pill tone={thread.category === 'Academic' ? 'sky' : 'amber'}>{thread.category}</Pill>
      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
        <ElearnIcon name={subjectIconKey(thread.subjectSlug, thread.subjectIcon)} size={13} />
        {thread.subjectName ?? 'General'}
      </span>
      <span className="ml-auto text-[10px] text-muted">{thread.createdAt}</span>
    </div>
    <h3 className="mt-2 text-sm font-extrabold leading-snug text-ink group-hover:text-brand-700">
      {thread.title}
    </h3>
    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{thread.body}</p>
    <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] font-semibold text-muted">
      <span>{thread.author} · {thread.authorRole}</span>
      <span className="ml-auto inline-flex items-center gap-1">
        <ThumbsUp size={11} aria-hidden="true" /> {thread.upvotes}
      </span>
      <span className="inline-flex items-center gap-1">
        <MessageSquare size={11} aria-hidden="true" /> {thread.answers.length}{' '}
        {thread.answers.length === 1 ? 'answer' : 'answers'}
      </span>
    </div>
  </Link>
);

export const LeaderboardTable = ({
  entries,
  highlight,
  compact = false,
  rankOffset = 0,
}: {
  entries: LeaderboardEntry[];
  highlight?: string;
  compact?: boolean;
  rankOffset?: number;
}) => (
  <ol className="overflow-hidden border border-line bg-white">
    {entries.map((entry, index) => (
      <li
        key={entry.name}
        className={`flex items-center gap-3 px-4 py-3 ${index > 0 ? 'border-t border-line' : ''} ${
          highlight === entry.name ? 'bg-brand-50' : ''
        }`}
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
            rankOffset + index < 3 ? 'bg-amber-100 text-amber-800' : 'bg-cream text-muted'
          }`}
        >
          {rankOffset + index + 1}
        </span>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-extrabold text-white ${entry.tone}`}
          aria-hidden="true"
        >
          {entry.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 truncate text-sm font-extrabold text-ink">
            {entry.name}
            <ElearnIcon
              name={leaderboardIconKey(rankOffset + index)}
              size={14}
              className="shrink-0 text-brand-600"
            />
          </span>
          <span className="block truncate text-[10px] font-semibold text-muted">
            {entry.cbtCount} CBTs · {entry.accuracy}% accuracy
          </span>
        </span>
        {!compact && (
          <span className="hidden items-center gap-1 text-[10px] font-semibold text-muted sm:inline-flex">
            <Flame size={12} className="text-orange-500" aria-hidden="true" /> {entry.streak} day streak
          </span>
        )}
        <span className="shrink-0 text-right">
          <span className="block text-sm font-extrabold text-brand-800">{entry.xp.toLocaleString()}</span>
          <span className="block text-[9px] font-bold uppercase tracking-wide text-muted">XP</span>
        </span>
      </li>
    ))}
  </ol>
);

export const EmptyState = ({
  icon = 'search',
  title,
  message,
  children,
}: {
  icon?: string;
  title: string;
  message?: string;
  children?: React.ReactNode;
}) => (
  <div className="border border-dashed border-line bg-white px-5 py-10 text-center">
    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded bg-brand-50 text-brand-700">
      <ElearnIcon name={icon} size={21} />
    </span>
    <p className="mt-3 text-sm font-extrabold text-ink">{title}</p>
    {message && <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">{message}</p>}
    {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
  </div>
);

export const TrophyIcon = Trophy;
export const ChevronRightIcon = ChevronRight;
export const BookOpenIcon = BookOpenCheck;
