import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  FileQuestion,
  GraduationCap,
  Layers,
  ListChecks,
  MessageSquare,
  Newspaper,
  RefreshCw,
  ShieldCheck,
  UserCog,
  Video,
} from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { ROUTES } from '@/routes/paths';
import { useElearnStaff } from '@/elearning/auth/ElearnAuthContext';
import {
  btnGhost,
  btnPrimary,
  ErrorBanner,
  LoadingBlock,
  PageHeader,
  SectionCard,
  StatusPill,
} from '@/components/elearn-admin/ElearnAdminUI';

const STAT_DEFS = [
  { key: 'students', label: 'Students', icon: GraduationCap, tone: 'bg-emerald-50 text-emerald-800', to: ROUTES.elearnStudents, permission: 'accounts.students' },
  { key: 'members', label: 'Members', icon: UserCog, tone: 'bg-sky-50 text-sky-800', to: ROUTES.elearnMembers, permission: 'accounts.members' },
  { key: 'admins', label: 'Admins', icon: ShieldCheck, tone: 'bg-violet-50 text-violet-800', to: ROUTES.elearnAdmins, permission: 'accounts.admins' },
  { key: 'subjects', label: 'Subjects', icon: Layers, tone: 'bg-amber-50 text-amber-800', to: ROUTES.elearnSubjects, permission: 'content.subjects' },
  { key: 'lessonsPublished', label: 'Published lessons', icon: BookOpenCheck, tone: 'bg-emerald-50 text-emerald-800', to: ROUTES.elearnLessons, permission: 'content.lessons' },
  { key: 'videosPublished', label: 'Published videos', icon: Video, tone: 'bg-rose-50 text-rose-800', to: ROUTES.elearnVideos, permission: 'content.videos' },
  { key: 'questions', label: 'Questions in bank', icon: FileQuestion, tone: 'bg-cyan-50 text-cyan-800', to: ROUTES.elearnQuestions, permission: 'assessments.questions' },
  { key: 'practiceSets', label: 'Practice sets', icon: ListChecks, tone: 'bg-indigo-50 text-indigo-800', to: ROUTES.elearnPracticeSets, permission: 'assessments.practice' },
  { key: 'attempts', label: 'CBT attempts', icon: BarChart3, tone: 'bg-teal-50 text-teal-800', to: ROUTES.elearnAttempts, permission: 'assessments.attempts' },
  { key: 'openThreads', label: 'Open Q&A threads', icon: MessageSquare, tone: 'bg-orange-50 text-orange-800', to: ROUTES.elearnQa, permission: 'community.qa' },
  { key: 'articles', label: 'News & guides', icon: Newspaper, tone: 'bg-fuchsia-50 text-fuchsia-800', to: ROUTES.elearnNews, permission: 'content.news' },
];

export const ElearnOverviewPage = () => {
  const { user, can } = useElearnStaff();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await elearnApi.get<any>('staff', '/overview');
      setData(res.data);
    } catch (err: any) {
      setError(err?.message ?? 'Could not load the overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = data?.stats ?? {};
  const visibleStats = STAT_DEFS.filter((item) => can(item.permission));

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] ?? 'there'}`}
        description="A live snapshot of the Elearning platform — content, assessments, accounts and community activity, wired straight to the Elearn API."
        action={
          <>
            {can('content.lessons') && (
              <Link to={ROUTES.elearnLessons} className={btnPrimary}>
                <BookOpenCheck size={14} aria-hidden="true" /> Manage lessons
              </Link>
            )}
            {can('assessments.questions') && (
              <Link to={ROUTES.elearnQuestions} className={btnGhost}>
                <FileQuestion size={14} aria-hidden="true" /> Question bank
              </Link>
            )}
          </>
        }
      />

      <ErrorBanner message={error} />

      {loading && !data ? (
        <LoadingBlock label="Loading Elearn overview…" />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {visibleStats.map((item) => {
              const Icon = item.icon;
              const value = stats[item.key] ?? 0;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  className="group rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-emerald-300"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.tone}`}>
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <ArrowRight
                      size={14}
                      className="text-muted/50 transition group-hover:translate-x-0.5 group-hover:text-emerald-700"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-3 font-display text-2xl font-extrabold leading-none text-ink">
                    {Number(value).toLocaleString()}
                  </p>
                  <p className="mt-1.5 text-[11px] font-bold text-muted">
                    {item.label}
                    {item.key === 'students' && stats.pendingStudents > 0 && (
                      <span className="ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-800">
                        {stats.pendingStudents} pending
                      </span>
                    )}
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
            <SectionCard
              title="Recent CBT attempts"
              subtitle={`Average score across all attempts: ${stats.averageScore ?? 0}%`}
              action={
                can('assessments.attempts') ? (
                  <Link to={ROUTES.elearnAttempts} className="text-[11px] font-extrabold text-emerald-700 hover:text-emerald-900">
                    View all
                  </Link>
                ) : undefined
              }
            >
              {(data.recentAttempts ?? []).length === 0 ? (
                <p className="text-xs text-muted">No CBT attempts yet. Students’ practice results will appear here.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.recentAttempts.map((attempt: any) => (
                    <li key={attempt.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          attempt.percent >= 70
                            ? 'bg-emerald-100 text-emerald-800'
                            : attempt.percent >= 50
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {attempt.percent}%
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-extrabold text-ink">{attempt.examTitle}</span>
                        <span className="block truncate text-[10px] font-semibold text-muted">
                          {attempt.studentName} · {attempt.score}/{attempt.total} · {attempt.date}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Recent questions"
              subtitle="Latest Ask & Answer threads"
              action={
                can('community.qa') ? (
                  <Link to={ROUTES.elearnQa} className="text-[11px] font-extrabold text-emerald-700 hover:text-emerald-900">
                    Moderate
                  </Link>
                ) : undefined
              }
            >
              {(data.recentThreads ?? []).length === 0 ? (
                <p className="text-xs text-muted">No questions yet.</p>
              ) : (
                <ul className="space-y-3">
                  {data.recentThreads.map((thread: any) => (
                    <li key={thread.id} className="rounded-xl border border-line bg-[#fbfdfc] px-3 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 text-xs font-extrabold leading-snug text-ink">{thread.title}</p>
                        <StatusPill status={thread.status} />
                      </div>
                      <p className="mt-1 text-[10px] font-semibold text-muted">
                        {thread.author} · {thread.subject} · {thread.answers} answer{thread.answers === 1 ? '' : 's'} · {thread.createdAt}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          {(data.recentStudents ?? []).length > 0 && (
            <SectionCard
              title="Newest students"
              action={
                can('accounts.students') ? (
                  <Link to={ROUTES.elearnStudents} className="text-[11px] font-extrabold text-emerald-700 hover:text-emerald-900">
                    Manage students
                  </Link>
                ) : undefined
              }
            >
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {data.recentStudents.map((student: any) => (
                  <div key={student.id} className="flex items-center gap-2.5 rounded-xl border border-line bg-[#fbfdfc] px-3 py-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-[10px] font-extrabold text-lime-300">
                      {student.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-extrabold text-ink">{student.name}</span>
                      <span className="block truncate text-[10px] text-muted">
                        {student.className ?? 'No class'} · {student.email}
                      </span>
                    </span>
                    <StatusPill status={student.status} />
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={load} className={btnGhost} disabled={loading}>
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh stats
            </button>
            {can('content.news') && (
              <Link to={ROUTES.elearnNews} className={btnGhost}>
                <Newspaper size={13} aria-hidden="true" /> Publish a study guide
              </Link>
            )}
            {can('assessments.practice') && (
              <Link to={ROUTES.elearnPracticeSets} className={btnGhost}>
                <ClipboardList size={13} aria-hidden="true" /> Build a practice set
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
