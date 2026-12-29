import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileBarChart2,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import { Card, ErrorState, LoadingSkeleton, Pill } from '@/components/dashboard/DashboardUI';
import {
  AreaChart,
  ChartCard,
  DonutChart,
  HorizontalBarChart,
} from '@/components/dashboard/charts/Charts';
import { apiGet } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';
import { sessionOptions } from '@/data/dashboard';
import { ROUTES } from '@/routes/paths';

interface StudentDetailed {
  period: { session: string; term: string; className: string; studentName: string; admissionNumber: string };
  rank: {
    position: number | null;
    classSize: number;
    average: number | null;
    classAverage: number | null;
    percentile: number | null;
  };
  termTrend: Array<{ term: string; label: string; average: number | null }>;
  subjects: Array<{ subject: string; score: number | null; classAverage: number | null }>;
  weakSubjects: Array<{ subject: string; score: number | null; classAverage: number | null }>;
  attendance: {
    marked: number;
    present: number;
    absent: number;
    rate: number;
    presentOnCard: number | null;
    absentOnCard: number | null;
  };
  fees: { chargedKobo: number; paidKobo: number; outstandingKobo: number };
  assignments: {
    total: number;
    submitted: number;
    pending: number;
    nextDue: { id: string; title: string; subject: string; dueAt: string } | null;
  };
  exams: { onlineCount: number; offlineCount: number; total: number; averageScore: number | null };
  materials: { total: number };
  calendar: {
    upcoming: Array<{ date: string; title: string; type: string }>;
  };
}

const TERMS = ['First Term', 'Second Term', 'Third Term'];

const naira = (kobo: number) =>
  `₦${(Math.max(0, kobo || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;

const MiniStat = ({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'bg-brand-50 text-brand-800',
}: {
  label: string;
  value: string;
  hint?: string;
  icon: typeof TrendingUp;
  tone?: string;
}) => (
  <div className="rounded-xl border border-line bg-white p-4 shadow-sm">
    <div className="flex items-start gap-3">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}>
        <Icon size={16} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">{label}</p>
        <p className="mt-0.5 truncate font-display text-lg font-extrabold text-ink">{value}</p>
        {hint && <p className="mt-0.5 truncate text-[11px] text-muted">{hint}</p>}
      </div>
    </div>
  </div>
);

export const StudentDetailedDashboard = () => {
  const academic = useAcademicSettings();
  const [session, setSession] = useState('');
  const [term, setTerm] = useState('');
  const sessions = academic.data?.data.sessionOptions ?? sessionOptions();

  const params = useMemo(() => {
    const query: Record<string, string> = {};
    if (session) query.session = session;
    if (term) query.term = term;
    return query;
  }, [session, term]);

  const query = useQuery({
    queryKey: ['student-detailed', session, term],
    queryFn: async () => (await apiGet<StudentDetailed>('/dashboard/student/detailed', params)).data,
    staleTime: 60_000,
    retry: false,
  });
  const data = query.data;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">My performance</p>
          <h2 className="mt-1 font-display text-xl font-extrabold text-ink">Results, rank & progress</h2>
          <p className="mt-1 text-xs text-muted">
            Calculated from your report cards, exam attempts, attendance and fees — only you see your rank details.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Session
            <select
              value={session || data?.period.session || academic.data?.data.session || ''}
              onChange={(event) => setSession(event.target.value)}
              className="ml-1.5 min-h-9 rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
            >
              {sessions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Term
            <select
              value={term || data?.period.term || academic.data?.data.term || ''}
              onChange={(event) => setTerm(event.target.value)}
              className="ml-1.5 min-h-9 rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
            >
              {TERMS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {query.isPending ? (
        <LoadingSkeleton rows={5} />
      ) : query.isError || !data ? (
        <ErrorState message="Could not load your performance details" onRetry={() => query.refetch()} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-line bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">Position in class</p>
                <Pill tone="emerald">{data.period.term}</Pill>
              </div>
              {data.rank.position && data.rank.classSize ? (
                <>
                  <p className="mt-2 font-display text-2xl font-extrabold text-ink">
                    {data.rank.position}
                    <span className="text-sm font-bold text-muted"> / {data.rank.classSize}</span>
                  </p>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand-50">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{
                        width: `${Math.max(
                          4,
                          Math.min(100, Math.round(((data.rank.classSize - data.rank.position + 1) / data.rank.classSize) * 100)),
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted">
                    Top {100 - (data.rank.percentile ?? 0) + 1}% · {data.rank.percentile ?? 0}th percentile
                    {data.rank.average != null ? ` · avg ${data.rank.average}%` : ''}
                    {data.rank.classAverage != null ? ` (class ${data.rank.classAverage}%)` : ''}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-xs text-muted">No ranked report card for this period yet.</p>
              )}
            </div>

            <MiniStat
              label="Term average"
              value={data.rank.average != null ? `${data.rank.average}%` : '—'}
              hint={
                data.rank.classAverage != null
                  ? `Class average ${data.rank.classAverage}%`
                  : 'No class average yet'
              }
              icon={TrendingUp}
              tone="bg-emerald-100 text-emerald-800"
            />
            <MiniStat
              label="Attendance"
              value={`${data.attendance.rate}%`}
              hint={`${data.attendance.present}/${data.attendance.marked} marked present`}
              icon={CalendarDays}
              tone="bg-sky-100 text-sky-800"
            />
            <MiniStat
              label="Fees outstanding"
              value={naira(data.fees.outstandingKobo)}
              hint={`${naira(data.fees.paidKobo)} paid of ${naira(data.fees.chargedKobo)}`}
              icon={CreditCard}
              tone={data.fees.outstandingKobo > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard
              title="Performance across terms"
              subtitle={`Average score per term · ${data.period.session}`}
            >
              <AreaChart
                data={data.termTrend
                  .filter((row) => row.average != null)
                  .map((row) => ({
                    label: row.label,
                    value: row.average ?? 0,
                    display: `${row.average}%`,
                  }))}
                maxValue={100}
                suffix="%"
                emptyMessage="No report-card scores recorded this session yet"
              />
            </ChartCard>

            <ChartCard
              title="Subject performance"
              subtitle={`${data.period.term} scores${data.subjects.some((row) => row.classAverage != null) ? ' · class average shown where available' : ''}`}
            >
              <HorizontalBarChart
                data={data.subjects
                  .filter((row) => row.score != null)
                  .slice()
                  .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
                  .slice(0, 10)
                  .map((row) => ({
                    label: row.subject,
                    value: row.score ?? 0,
                    display:
                      row.classAverage != null
                        ? `${row.score}% · avg ${row.classAverage}%`
                        : `${row.score}%`,
                  }))}
                suffix="%"
                emptyMessage="No subject scores recorded for this term yet"
              />
            </ChartCard>

            <ChartCard
              title="Weak subjects to focus on"
              subtitle="Lowest scores below your class average or pass mark"
            >
              {data.weakSubjects.length === 0 ? (
                <p className="rounded border border-dashed border-line bg-cream/60 px-4 py-8 text-center text-xs font-semibold text-emerald-700">
                  Great work — no weak subjects detected for this term.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.weakSubjects.map((row) => (
                    <li
                      key={row.subject}
                      className="flex items-center justify-between gap-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2 font-bold text-ink">
                        <AlertTriangle size={14} className="shrink-0 text-amber-700" aria-hidden="true" />
                        <span className="truncate">{row.subject}</span>
                      </span>
                      <span className="shrink-0 font-extrabold text-amber-800">
                        {row.score ?? '—'}%
                        {row.classAverage != null ? (
                          <span className="ml-1 font-semibold text-muted">· class {row.classAverage}%</span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-bold">
                <Link to={ROUTES.studentResults} className="text-brand-700 hover:underline">
                  Open results board →
                </Link>
                <Link to={ROUTES.studentResultNotification} className="text-brand-700 hover:underline">
                  Full result notification →
                </Link>
              </div>
            </ChartCard>

            <ChartCard title="Attendance & fees snapshot" subtitle={`${data.period.session} · ${data.period.term}`}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <DonutChart
                    data={[
                      { label: 'Present', value: data.attendance.present, color: '#0b6b3a' },
                      { label: 'Absent', value: data.attendance.absent, color: '#f59e0b' },
                    ]}
                    centerTitle={`${data.attendance.rate}%`}
                    centerSub="attendance"
                    size={124}
                  />
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2 rounded border border-line bg-cream px-3 py-2">
                    <span className="text-muted">School fees charged</span>
                    <span className="font-extrabold text-ink">{naira(data.fees.chargedKobo)}</span>
                  </div>
                  <div className="flex justify-between gap-2 rounded border border-line bg-cream px-3 py-2">
                    <span className="text-muted">Paid</span>
                    <span className="font-extrabold text-emerald-700">{naira(data.fees.paidKobo)}</span>
                  </div>
                  <div className="flex justify-between gap-2 rounded border border-line bg-cream px-3 py-2">
                    <span className="text-muted">Outstanding</span>
                    <span className="font-extrabold text-amber-700">{naira(data.fees.outstandingKobo)}</span>
                  </div>
                  <Link to={ROUTES.studentTransactions} className="inline-block pt-1 text-[11px] font-bold text-brand-700 hover:underline">
                    View my transactions →
                  </Link>
                </div>
              </div>
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="p-4">
              <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-brand-700">
                <ClipboardList size={14} aria-hidden="true" /> Assignments
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold text-ink">
                {data.assignments.pending}
                <span className="text-sm font-bold text-muted"> pending</span>
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-50">
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{
                    width: `${
                      data.assignments.total
                        ? Math.round((data.assignments.submitted / data.assignments.total) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                {data.assignments.submitted}/{data.assignments.total} submitted
              </p>
              {data.assignments.nextDue && (
                <p className="mt-1 text-[11px] font-semibold text-amber-700">
                  Next: {data.assignments.nextDue.title} · due{' '}
                  {new Date(data.assignments.nextDue.dueAt).toLocaleDateString()}
                </p>
              )}
              <Link to={ROUTES.studentAssignments} className="mt-2 inline-block text-[11px] font-bold text-brand-700 hover:underline">
                Open assignments →
              </Link>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-brand-700">
                <GraduationCap size={14} aria-hidden="true" /> Exam attempts
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold text-ink">
                {data.exams.averageScore != null ? `${data.exams.averageScore}%` : '—'}
                <span className="text-sm font-bold text-muted"> average</span>
              </p>
              <p className="mt-1 text-[11px] text-muted">
                {data.exams.onlineCount} online · {data.exams.offlineCount} offline attempt(s)
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
                <Link to={ROUTES.examDashboard} className="text-brand-700 hover:underline">
                  Open examinations →
                </Link>
                <Link to={ROUTES.studentResults} className="text-brand-700 hover:underline">
                  My results →
                </Link>
              </div>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-brand-700">
                <CalendarDays size={14} aria-hidden="true" /> Upcoming calendar
              </p>
              {data.calendar.upcoming.length === 0 ? (
                <p className="mt-2 text-xs text-muted">No upcoming calendar events.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {data.calendar.upcoming.slice(0, 4).map((event) => (
                    <li key={`${event.date}-${event.title}`} className="flex items-center justify-between gap-2 text-xs">
                      <span className="min-w-0 truncate font-semibold text-ink">{event.title}</span>
                      <span className="shrink-0 text-[10px] font-bold text-muted">
                        {new Date(`${event.date}T00:00:00`).toLocaleDateString([], {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link to={ROUTES.studentCalendar} className="mt-2 inline-block text-[11px] font-bold text-brand-700 hover:underline">
                Open school calendar →
              </Link>
            </Card>
          </div>

          <Card className="p-4">
            <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">Full portal at a glance</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Results board', to: ROUTES.studentResults, icon: FileBarChart2 },
                { label: 'Result notification', to: ROUTES.studentResultNotification, icon: ClipboardList },
                { label: 'Fees & transactions', to: ROUTES.studentTransactions, icon: CreditCard },
                { label: 'Assignments', to: ROUTES.studentAssignments, icon: BookOpenCheck },
                { label: 'Virtual classes', to: ROUTES.studentVirtualClass, icon: GraduationCap },
                { label: 'Materials', to: ROUTES.studentMaterials, icon: BookOpenCheck },
                { label: 'School calendar', to: ROUTES.studentCalendar, icon: CalendarDays },
                { label: 'Conduct record', to: ROUTES.studentConduct, icon: AlertTriangle },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="flex items-center gap-2 rounded-lg border border-line bg-cream/50 px-3 py-2.5 text-xs font-bold text-ink transition hover:border-brand-400 hover:bg-brand-50"
                  >
                    <Icon size={14} className="text-brand-600" aria-hidden="true" />
                    <span className="min-w-0 truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </section>
  );
};
