import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CreditCard,
  FileQuestion,
  FileText,
  GraduationCap,
  Mail,
  Megaphone,
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { Card, ErrorState, LoadingSkeleton, Pill } from '@/components/dashboard/DashboardUI';
import {
  AreaChart,
  ChartCard,
  DonutChart,
  HorizontalBarChart,
  VerticalBarChart,
  compactNumber,
} from '@/components/dashboard/charts/Charts';
import { apiGet } from '@/lib/api';

const TERMS = ['First Term', 'Second Term', 'Third Term'];

const formatNaira = (kobo: number) =>
  `₦${(Math.max(0, kobo || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;

const formatNairaShort = (kobo: number) => `₦${compactNumber(Math.max(0, kobo || 0) / 100)}`;

const roleTone = (tone: string) => {
  switch (tone) {
    case 'emerald':
      return 'bg-emerald-100 text-emerald-800';
    case 'amber':
      return 'bg-amber-100 text-amber-800';
    case 'rose':
      return 'bg-rose-100 text-rose-800';
    case 'sky':
      return 'bg-sky-100 text-sky-800';
    case 'violet':
      return 'bg-violet-100 text-violet-800';
    default:
      return 'bg-brand-50 text-brand-800';
  }
};

interface AdminDetailed {
  generatedAt: string;
  period: { session: string; term: string; today: string };
  overview: {
    students: number;
    pendingStudents: number;
    teachers: number;
    staff: number;
    classes: number;
    subjects: number;
    exams: number;
    questions: number;
    questionsAllTime: number;
    competitions: number;
    combinations: number;
    deploymentSecurity: number;
  };
  performance: {
    termAverages: Array<{ label: string; average: number; count: number }>;
    subjectAverages: Array<{ subject: string; average: number; count: number }>;
    subjectSource: string;
    examAverages: { online: number | null; onlineCount: number; offline: number | null; offlineCount: number };
  };
  finance: {
    expectedKobo: number;
    collectedKobo: number;
    outstandingKobo: number;
    collectionRate: number;
    chargesCount: number;
    paymentsCount: number;
    pendingApprovals: number;
    pendingAmountKobo: number;
    approvedExpenditureKobo: number;
    pendingExpenses: number;
    feeGroups: number;
    feeNotices: number;
    monthlyCollections: Array<{ label: string; amountKobo: number; count: number }>;
  };
  attendance: {
    date: string;
    totalStudents: number;
    marked: number;
    present: number;
    absent: number;
    completed: number;
    staffCheckins: number;
    presentRate: number;
  };
  people: {
    enrolmentByClass: Array<{ name: string; count: number }>;
    pendingStudents: number;
    statusDefinitions: number;
  };
  academics: {
    onlineResults: number;
    offlineResults: number;
    onlineSessions: number;
    onlineSessionsInProgress: number;
    offlineSessions: number;
    reportCards: number;
    remarksWritten: number;
    commentsWritten: number;
    resultNotification: { available?: boolean; status?: string; message?: string } | null;
    assignments: { total: number; pendingGrading: number };
    virtualClasses: { total: number; live: number; upcoming: number };
    deployments: { total: number; byStatus: Record<string, number> };
    omrScans: number;
    omrAnswerKeys: number;
    questionsBySubject: Array<{ subject: string; count: number }>;
  };
  communication: {
    enquiries: {
      total: number;
      new: number;
      contacted: number;
      closed: number;
      byKind: Record<string, number>;
      trend: Array<{ label: string; count: number }>;
    };
    forms: { total: number; published: number; responses: number };
    news: {
      total: number;
      latest: Array<{ id: string; title: string; category: string; isPublished: boolean; createdAt: string }>;
    };
    materials: { total: number; published: number };
    ticker: { enabled: boolean; messages: number };
  };
  website: {
    pagesTotal: number;
    publishedPages: number;
    pagesWithDrafts: number;
    testimonials: number;
    gallery: number;
    maintenance: { shutdown: boolean; preset: string; title: string | null; statusCode: number } | null;
  };
  settings: {
    session: string;
    term: string;
    termDates: Record<string, { from: string; to: string }>;
    grading: { a: number; b: number; c: number; d: number; f: number };
    sessionOptions: string[];
    assistantContext: { configured: boolean; length: number; updatedAt: string | null };
    pageAccessRules: number;
    layoutProfiles: number;
    calendars: number;
    auditTotal: number;
    recentAudit: Array<{ id: string; action: string; description: string; userName: string; createdAt: string }>;
    promotionAlert: { id: string; title: string; message: string } | null;
  };
}

const KpiTile = ({
  label,
  value,
  hint,
  to,
  icon: Icon,
  tone = 'brand',
}: {
  label: string;
  value: string;
  hint?: string;
  to: string;
  icon: typeof Activity;
  tone?: string;
}) => (
  <Link
    to={to}
    className="group flex items-start gap-3 rounded-xl border border-line bg-white p-4 shadow-sm transition hover:border-brand-400 hover:shadow"
  >
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${roleTone(tone)}`}>
      <Icon size={18} aria-hidden="true" />
    </span>
    <span className="min-w-0">
      <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted">{label}</span>
      <span className="mt-0.5 block truncate font-display text-xl font-extrabold text-ink">{value}</span>
      {hint && <span className="mt-0.5 block truncate text-[11px] text-muted">{hint}</span>}
    </span>
  </Link>
);

const GlanceCard = ({
  title,
  icon: Icon,
  to,
  rows,
  footer,
}: {
  title: string;
  icon: typeof Activity;
  to: string;
  rows: Array<{ label: string; value: string; hint?: string; tone?: string }>;
  footer?: React.ReactNode;
}) => (
  <section className="rounded-xl border border-line bg-white shadow-sm">
    <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
      <h3 className="inline-flex items-center gap-2 font-display text-sm font-extrabold text-ink">
        <Icon size={15} className="text-brand-600" aria-hidden="true" /> {title}
      </h3>
      <Link to={to} className="text-[11px] font-bold text-brand-700 hover:underline">
        Open
      </Link>
    </header>
    <dl className="divide-y divide-line/70">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
          <dt className="min-w-0 text-muted">
            <span className="block font-semibold text-ink">{row.label}</span>
            {row.hint && <span className="block text-[10px] text-muted">{row.hint}</span>}
          </dt>
          <dd className={`shrink-0 text-right text-xs font-extrabold ${row.tone ?? 'text-brand-800'}`}>{row.value}</dd>
        </div>
      ))}
    </dl>
    {footer && <div className="border-t border-line px-4 py-2.5 text-[11px] text-muted">{footer}</div>}
  </section>
);

export const AdminDetailedDashboard = () => {
  const [sessionFilter, setSessionFilter] = useState('');
  const [termFilter, setTermFilter] = useState('');
  const params = useMemo(() => {
    const query: Record<string, string> = {};
    if (sessionFilter) query.session = sessionFilter;
    if (termFilter) query.term = termFilter;
    return query;
  }, [sessionFilter, termFilter]);

  const query = useQuery({
    queryKey: ['admin-detailed', sessionFilter, termFilter],
    queryFn: async () => (await apiGet<AdminDetailed>('/dashboard/admin/detailed', params)).data,
    staleTime: 60_000,
    retry: false,
  });
  const data = query.data;

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton rows={4} />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-white" />
          <div className="h-64 animate-pulse rounded-xl bg-white" />
        </div>
        <LoadingSkeleton rows={8} />
      </div>
    );
  }
  if (query.isError || !data) {
    return <ErrorState message="Could not load the detailed dashboard" onRetry={() => query.refetch()} />;
  }

  const period = data.period;
  const sessionOptions = data.settings.sessionOptions?.length
    ? data.settings.sessionOptions
    : [period.session];
  const selectedSession = sessionFilter || period.session;
  const selectedTerm = termFilter || period.term;

  const performancePoints = data.performance.termAverages
    .filter((row) => row.count > 0)
    .map((row) => ({
      label: row.label,
      value: row.average,
      display: `${row.average}%`,
      hint: `${row.count} score${row.count === 1 ? '' : 's'}`,
    }));

  const subjectPoints = data.performance.subjectAverages.slice(0, 8).map((row) => ({
    label: row.subject,
    value: row.average,
    display: `${row.average}%`,
  }));

  const enrolmentPoints = data.people.enrolmentByClass.slice(0, 8).map((row) => ({
    label: row.name,
    value: row.count,
  }));

  const questionPoints = data.academics.questionsBySubject.slice(0, 8).map((row) => ({
    label: row.subject,
    value: row.count,
  }));

  const enquiryTrend = data.communication.enquiries.trend.map((row) => ({
    label: row.label,
    value: row.count,
  }));

  const monthlyCollections = data.finance.monthlyCollections.map((row) => ({
    label: row.label,
    value: row.amountKobo,
    display: formatNairaShort(row.amountKobo),
  }));

  const auditPreview = data.settings.recentAudit;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-sm">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">Detailed analytics</p>
          <p className="mt-0.5 text-xs text-muted">
            Showing <strong className="text-ink">{period.session} · {period.term}</strong> unless stated otherwise ·
            updated {new Date(data.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Session
            <select
              value={selectedSession}
              onChange={(event) => setSessionFilter(event.target.value)}
              className="ml-1.5 min-h-9 rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
            >
              {!sessionOptions.includes(selectedSession) && (
                <option value={selectedSession}>{selectedSession}</option>
              )}
              {sessionOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Term
            <select
              value={selectedTerm}
              onChange={(event) => setTermFilter(event.target.value)}
              className="ml-1.5 min-h-9 rounded border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-brand-500"
            >
              {TERMS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-3 text-xs font-bold text-brand-800 hover:border-brand-500"
          >
            <RefreshCw size={13} className={query.isFetching ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
          </button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          label="Fees collected"
          value={formatNaira(data.finance.collectedKobo)}
          hint={`${data.finance.collectionRate}% of ${formatNaira(data.finance.expectedKobo)} expected`}
          to="/dashboard/admin/finance"
          icon={Wallet}
          tone="emerald"
        />
        <KpiTile
          label="Enquiries"
          value={String(data.communication.enquiries.total)}
          hint={`${data.communication.enquiries.new} new waiting`}
          to="/dashboard/admin/enquiries"
          icon={Mail}
          tone="sky"
        />
        <KpiTile
          label="Students"
          value={data.overview.students.toLocaleString()}
          hint={`${data.overview.pendingStudents} pending approval · ${data.overview.classes} classes`}
          to="/dashboard/admin/students"
          icon={Users}
          tone="brand"
        />
        <KpiTile
          label="Teachers & staff"
          value={(data.overview.teachers + data.overview.staff).toLocaleString()}
          hint={`${data.overview.teachers} teachers · ${data.overview.staff} admin/member`}
          to="/dashboard/admin/teachers"
          icon={GraduationCap}
          tone="violet"
        />
        <KpiTile
          label="Exams & questions"
          value={`${data.overview.exams} / ${data.overview.questions}`}
          hint={`${data.overview.questionsAllTime} questions all-time · ${data.overview.subjects} subjects`}
          to="/dashboard/admin/exams"
          icon={FileQuestion}
          tone="amber"
        />
        <KpiTile
          label="Online / offline results"
          value={`${data.academics.onlineResults} / ${data.academics.offlineResults}`}
          hint={`${data.academics.onlineSessionsInProgress} session(s) in progress`}
          to="/dashboard/admin/exams/results"
          icon={BarChart3}
          tone="sky"
        />
        <KpiTile
          label="Attendance today"
          value={`${data.attendance.presentRate}%`}
          hint={`${data.attendance.present} present · ${data.attendance.marked}/${data.attendance.totalStudents} marked`}
          to="/dashboard/admin/attendance"
          icon={CheckCircle2}
          tone="emerald"
        />
        <KpiTile
          label="Pending payments"
          value={String(data.finance.pendingApprovals)}
          hint={`${formatNaira(data.finance.pendingAmountKobo)} awaiting approval`}
          to="/dashboard/admin/finance"
          icon={CreditCard}
          tone={data.finance.pendingApprovals ? 'amber' : 'brand'}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Performance this year"
          subtitle={`Average score by term in ${period.session} (${data.performance.subjectSource === 'grades' ? 'report-card scores' : 'exam results'})`}
          action={
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              <Pill tone="emerald">
                Online avg {data.performance.examAverages.online != null ? `${data.performance.examAverages.online}%` : '—'}
              </Pill>
              <Pill tone="sky">
                Offline avg {data.performance.examAverages.offline != null ? `${data.performance.examAverages.offline}%` : '—'}
              </Pill>
            </div>
          }
        >
          <AreaChart
            data={performancePoints}
            maxValue={100}
            suffix="%"
            emptyMessage="No term scores recorded for this session yet"
          />
          {data.performance.termAverages.some((row) => row.count > 0) && (
            <p className="mt-2 text-[11px] text-muted">
              {data.performance.termAverages.map((row) => `${row.label}: ${row.count} score${row.count === 1 ? '' : 's'}`).join(' · ')}
            </p>
          )}
        </ChartCard>

        <ChartCard
          title="Performance across subjects"
          subtitle={`Average score (%) by subject · ${data.performance.subjectSource === 'grades' ? 'report-card entries' : 'exam submissions'}`}
        >
          <HorizontalBarChart
            data={subjectPoints}
            formatter={(value) => `${value}%`}
            color="#0b6b3a"
            emptyMessage="No subject performance data for this session yet"
          />
        </ChartCard>

        <ChartCard title="Fee collection" subtitle={`${period.term} · ${period.session}`}>
          <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <DonutChart
              data={[
                { label: 'Collected', value: data.finance.collectedKobo, color: '#0b6b3a' },
                { label: 'Outstanding', value: data.finance.outstandingKobo, color: '#f59e0b' },
              ]}
              centerTitle={`${data.finance.collectionRate}%`}
              centerSub="collected"
            />
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-3 rounded border border-line bg-cream px-3 py-2">
                <dt className="text-muted">Expected</dt>
                <dd className="font-extrabold text-ink">{formatNaira(data.finance.expectedKobo)}</dd>
              </div>
              <div className="flex justify-between gap-3 rounded border border-line bg-cream px-3 py-2">
                <dt className="text-muted">Collected</dt>
                <dd className="font-extrabold text-emerald-700">{formatNaira(data.finance.collectedKobo)}</dd>
              </div>
              <div className="flex justify-between gap-3 rounded border border-line bg-cream px-3 py-2">
                <dt className="text-muted">Outstanding</dt>
                <dd className="font-extrabold text-amber-700">{formatNaira(data.finance.outstandingKobo)}</dd>
              </div>
              <p className="text-[11px] text-muted">
                {data.finance.chargesCount} charge(s) · {data.finance.paymentsCount} confirmed payment(s)
              </p>
            </dl>
          </div>
        </ChartCard>

        <ChartCard title="Monthly collections" subtitle="Confirmed & reversed payments over the last 6 months">
          <VerticalBarChart
            data={monthlyCollections}
            formatter={(value) => formatNairaShort(value)}
            color="#0b6b3a"
            emptyMessage="No payments recorded in the last 6 months"
          />
        </ChartCard>

        <ChartCard
          title="Enquiries — last 14 days"
          subtitle={`${data.communication.enquiries.total} total · ${data.communication.enquiries.new} new · ${data.communication.enquiries.contacted} contacted · ${data.communication.enquiries.closed} closed`}
        >
          <VerticalBarChart
            data={enquiryTrend}
            formatter={(value) => String(value)}
            color="#0284c7"
            emptyMessage="No enquiries in the last 14 days"
          />
          <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
            <Pill tone="sky">Contact {data.communication.enquiries.byKind.CONTACT ?? 0}</Pill>
            <Pill tone="violet">Callback {data.communication.enquiries.byKind.CALLBACK ?? 0}</Pill>
            <Pill tone="amber">Admission {data.communication.enquiries.byKind.ADMISSION ?? 0}</Pill>
          </div>
        </ChartCard>

        <ChartCard title="Enrolment by class" subtitle="Active students per class">
          <HorizontalBarChart
            data={enrolmentPoints}
            formatter={(value) => value.toLocaleString()}
            color="#6d28d9"
            emptyMessage="No active students yet"
          />
        </ChartCard>

        <ChartCard title="Questions added by subject" subtitle={`Current session · ${data.overview.questions} question(s) in ${period.session}`}>
          <HorizontalBarChart
            data={questionPoints}
            formatter={(value) => value.toLocaleString()}
            color="#d97706"
            emptyMessage="No questions added for this session yet"
          />
        </ChartCard>
      </div>

      {/* Sidebar-by-sidebar glance cards */}
      <div className="grid gap-4 xl:grid-cols-2">
        <GlanceCard
          title="Members & people"
          icon={Users}
          to="/dashboard/admin/students"
          rows={[
            { label: 'Active students', value: data.overview.students.toLocaleString() },
            {
              label: 'Pending student approvals',
              value: data.overview.pendingStudents.toLocaleString(),
              tone: data.overview.pendingStudents ? 'text-amber-700' : 'text-emerald-700',
            },
            { label: 'Teachers', value: data.overview.teachers.toLocaleString() },
            { label: 'Admins & members', value: data.overview.staff.toLocaleString() },
            { label: 'Classes', value: data.overview.classes.toLocaleString() },
            { label: 'Teacher statuses', value: data.people.statusDefinitions.toLocaleString() },
            {
              label: 'Largest class',
              value: data.people.enrolmentByClass[0]
                ? `${data.people.enrolmentByClass[0].name} (${data.people.enrolmentByClass[0].count})`
                : '—',
            },
          ]}
        />

        <GlanceCard
          title="Payments & transactions"
          icon={Wallet}
          to="/dashboard/admin/finance"
          rows={[
            { label: 'Collected this term', value: formatNaira(data.finance.collectedKobo), tone: 'text-emerald-700' },
            { label: 'Outstanding', value: formatNaira(data.finance.outstandingKobo), tone: 'text-amber-700' },
            { label: 'Expected this term', value: formatNaira(data.finance.expectedKobo) },
            {
              label: 'Payments awaiting approval',
              value: `${data.finance.pendingApprovals} (${formatNaira(data.finance.pendingAmountKobo)})`,
              tone: data.finance.pendingApprovals ? 'text-amber-700' : 'text-brand-800',
            },
            { label: 'Approved expenditures', value: formatNaira(data.finance.approvedExpenditureKobo) },
            { label: 'Expenditures pending review', value: data.finance.pendingExpenses.toLocaleString() },
            { label: 'Fee groups · active fee notices', value: `${data.finance.feeGroups} · ${data.finance.feeNotices}` },
          ]}
        />

        <GlanceCard
          title="Students' attendance today"
          icon={CheckCircle2}
          to="/dashboard/admin/attendance"
          rows={[
            { label: 'Date', value: data.attendance.date },
            { label: 'Present', value: `${data.attendance.present} (${data.attendance.presentRate}%)`, tone: 'text-emerald-700' },
            { label: 'Marked', value: `${data.attendance.marked} / ${data.attendance.totalStudents}` },
            { label: 'Not marked', value: data.attendance.absent.toLocaleString(), tone: data.attendance.absent ? 'text-amber-700' : 'text-brand-800' },
            { label: 'Checked out', value: data.attendance.completed.toLocaleString() },
            { label: 'Staff check-ins', value: data.attendance.staffCheckins.toLocaleString() },
          ]}
        />

        <GlanceCard
          title="Academics & results"
          icon={GraduationCap}
          to="/dashboard/admin/exams"
          rows={[
            {
              label: 'Report cards generated',
              value: `${data.academics.reportCards} · ${period.term}`,
              hint: `${data.academics.remarksWritten} remarks · ${data.academics.commentsWritten} principal comments written`,
            },
            {
              label: 'Result notification window',
              value: data.academics.resultNotification?.status ?? '—',
              hint: data.academics.resultNotification?.message,
              tone: data.academics.resultNotification?.available ? 'text-emerald-700' : 'text-amber-700',
            },
            {
              label: 'Online / offline results',
              value: `${data.academics.onlineResults} / ${data.academics.offlineResults}`,
              hint: `Avg online ${data.performance.examAverages.online ?? '—'}% · offline ${data.performance.examAverages.offline ?? '—'}%`,
            },
            {
              label: 'Exam sessions',
              value: `${data.academics.onlineSessions + data.academics.offlineSessions}`,
              hint: `${data.academics.onlineSessionsInProgress} online in progress · ${data.academics.offlineSessions} offline`,
            },
            {
              label: 'Assignments · pending grading',
              value: `${data.academics.assignments.total} · ${data.academics.assignments.pendingGrading}`,
              tone: data.academics.assignments.pendingGrading ? 'text-amber-700' : 'text-brand-800',
            },
            {
              label: 'Virtual classes',
              value: `${data.academics.virtualClasses.upcoming} upcoming · ${data.academics.virtualClasses.live} live`,
              hint: `${data.academics.virtualClasses.total} total`,
            },
            {
              label: 'Deployments · OMR scans',
              value: `${data.academics.deployments.total} · ${data.academics.omrScans}`,
              hint: `${data.academics.omrAnswerKeys} OMR answer key(s) · ${data.overview.deploymentSecurity} security profile(s)`,
            },
            {
              label: 'Subject combinations',
              value: data.overview.combinations.toLocaleString(),
            },
          ]}
          footer={
            <Link to="/dashboard/admin/exams/questions" className="font-bold text-brand-700 hover:underline">
              Open question bank · {data.overview.questions} question(s) this session
            </Link>
          }
        />

        <GlanceCard
          title="Communication & content"
          icon={Megaphone}
          to="/dashboard/admin/enquiries"
          rows={[
            {
              label: 'Enquiries',
              value: `${data.communication.enquiries.total} total · ${data.communication.enquiries.new} new`,
              tone: data.communication.enquiries.new ? 'text-amber-700' : 'text-brand-800',
            },
            {
              label: 'Forms',
              value: `${data.communication.forms.published}/${data.communication.forms.total} published`,
              hint: `${data.communication.forms.responses} response(s)`,
            },
            {
              label: 'News & events',
              value: data.communication.news.total.toLocaleString(),
              hint: data.communication.news.latest[0]?.title,
            },
            {
              label: 'Materials',
              value: data.communication.materials.total.toLocaleString(),
              hint: `${data.communication.materials.published} published`,
            },
            {
              label: 'News ticker',
              value: data.communication.ticker.enabled ? 'Visible' : 'Hidden',
              hint: `${data.communication.ticker.messages} message(s)`,
              tone: data.communication.ticker.enabled ? 'text-emerald-700' : 'text-muted',
            },
            {
              label: 'Result notification',
              value: data.academics.resultNotification?.available ? 'Open' : data.academics.resultNotification?.status ?? '—',
              tone: data.academics.resultNotification?.available ? 'text-emerald-700' : 'text-amber-700',
            },
            {
              label: 'UncleTeepedia competitions',
              value: data.overview.competitions.toLocaleString(),
            },
          ]}
          footer={
            <div className="flex flex-wrap gap-3 font-bold">
              <Link to="/dashboard/admin/uncleteepedia" className="text-brand-700 hover:underline">UncleTeepedia</Link>
              <Link to="/dashboard/admin/news" className="text-brand-700 hover:underline">News</Link>
              <Link to="/dashboard/admin/materials" className="text-brand-700 hover:underline">Materials</Link>
              <Link to="/dashboard/admin/forms" className="text-brand-700 hover:underline">Forms</Link>
              <Link to="/dashboard/admin/forms/responses" className="text-brand-700 hover:underline">Responses</Link>
            </div>
          }
        />

        <GlanceCard
          title="Website & customization"
          icon={Megaphone}
          to="/dashboard/admin/customization"
          rows={[
            {
              label: 'Published website pages',
              value: `${data.website.publishedPages} / ${data.website.pagesTotal}`,
              hint: `${data.website.pagesWithDrafts} page(s) with unpublished drafts`,
              tone: data.website.pagesWithDrafts ? 'text-amber-700' : 'text-brand-800',
            },
            {
              label: 'Testimonials · gallery images',
              value: `${data.website.testimonials} · ${data.website.gallery}`,
            },
            {
              label: 'Site maintenance mode',
              value: data.website.maintenance?.shutdown ? `ON (${data.website.maintenance.statusCode})` : 'Off',
              hint: data.website.maintenance?.title ?? undefined,
              tone: data.website.maintenance?.shutdown ? 'text-rose-700' : 'text-emerald-700',
            },
            {
              label: 'AI assistant context',
              value: data.settings.assistantContext.configured
                ? `${data.settings.assistantContext.length.toLocaleString()} chars`
                : 'Not configured',
              hint: data.settings.assistantContext.updatedAt
                ? `Updated ${new Date(data.settings.assistantContext.updatedAt).toLocaleDateString()}`
                : 'Using website content only',
              tone: data.settings.assistantContext.configured ? 'text-emerald-700' : 'text-amber-700',
            },
          ]}
          footer={
            <div className="flex flex-wrap gap-3 font-bold">
              <Link to="/dashboard/admin/customization" className="text-brand-700 hover:underline">Open customization</Link>
              <Link to="/dashboard/admin/settings" className="text-brand-700 hover:underline">Edit AI context in Settings</Link>
            </div>
          }
        />

        <GlanceCard
          title="Settings, calendar & access"
          icon={Settings}
          to="/dashboard/admin/settings"
          rows={[
            {
              label: 'Current academic period',
              value: `${data.settings.session} · ${data.settings.term}`,
              hint: `Selected view: ${period.session} · ${period.term}`,
            },
            {
              label: 'Grading boundaries',
              value: `A≥${data.settings.grading.a} B≥${data.settings.grading.b} C≥${data.settings.grading.c} D≥${data.settings.grading.d}`,
            },
            {
              label: 'Term dates',
              value: `${data.settings.termDates?.[data.settings.term]?.from ?? '—'} → ${data.settings.termDates?.[data.settings.term]?.to ?? '—'}`,
            },
            {
              label: 'Page access rules · layout profiles',
              value: `${data.settings.pageAccessRules} · ${data.settings.layoutProfiles}`,
            },
            { label: 'Academic calendars', value: data.settings.calendars.toLocaleString() },
            { label: 'Audit log entries', value: data.settings.auditTotal.toLocaleString() },
            {
              label: 'Promotion alert',
              value: data.settings.promotionAlert ? 'Active' : 'None',
              hint: data.settings.promotionAlert?.title,
              tone: data.settings.promotionAlert ? 'text-amber-700' : 'text-brand-800',
            },
          ]}
          footer={
            <div className="flex flex-wrap gap-3 font-bold">
              <Link to="/dashboard/admin/settings" className="text-brand-700 hover:underline">Settings</Link>
              <Link to="/dashboard/admin/calendar" className="text-brand-700 hover:underline">Calendar</Link>
              <Link to="/dashboard/admin/audit-log" className="text-brand-700 hover:underline">Audit log</Link>
            </div>
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-display text-sm font-extrabold text-ink">
              <Activity size={15} className="text-brand-600" aria-hidden="true" /> Recent activity
            </h3>
            <Link to="/dashboard/admin/audit-log" className="text-[11px] font-bold text-brand-700 hover:underline">
              Open audit log
            </Link>
          </div>
          {auditPreview.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted">No audit activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-line/70">
              {auditPreview.map((row) => (
                <li key={row.id} className="py-2.5 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-ink">{row.description}</p>
                    <span className="shrink-0 text-[10px] text-muted">
                      {new Date(row.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {row.userName} · <span className="font-mono">{row.action}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-display text-sm font-extrabold text-ink">
              <FileText size={15} className="text-brand-600" aria-hidden="true" /> Latest announcements
            </h3>
            <Link to="/dashboard/admin/news" className="text-[11px] font-bold text-brand-700 hover:underline">
              Manage news
            </Link>
          </div>
          {data.communication.news.latest.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted">No announcements yet.</p>
          ) : (
            <ul className="divide-y divide-line/70">
              {data.communication.news.latest.map((notice) => (
                <li key={notice.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{notice.title}</span>
                    <span className="text-[10px] text-muted">
                      {notice.category} · {new Date(notice.createdAt).toLocaleDateString()}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                      notice.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {notice.isPublished ? 'Published' : 'Draft'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <p className="flex items-center gap-2 text-[11px] text-muted">
        <ShieldCheck size={13} aria-hidden="true" />
        Detailed dashboard is visible to school admins and owners only. Data refreshes on demand and every 60 seconds.
      </p>
    </div>
  );
};
