import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BadgeCheck, CalendarCheck, ShieldAlert, Wallet } from 'lucide-react';
import {
  Card,
  CardHead,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Pill,
  StatTile,
  TableWrap,
  Td,
  Th,
} from '@/components/dashboard/DashboardUI';
import { apiGet, formatNaira } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { ROUTES } from '@/routes/paths';

interface MemberOverview {
  statusNames: string[];
  keys: Array<'BURSAR' | 'SECRETARY'>;
  primaryStatus: 'BURSAR' | 'SECRETARY' | null;
  hasStatus: boolean;
  pages: string[];
  permissions: string[];
  academic: { session: string; term: string };
  finance?: {
    session: string;
    term: string;
    collectedKobo: number;
    myPaymentsCount: number;
    pendingApprovals: number;
    recentPayments: Array<{
      id: string;
      receiptNo: string;
      amountKobo: number;
      status: string;
      method: string;
      category: string;
      studentName: string;
      paidAt: string;
    }>;
  };
  attendance?: {
    date: string;
    totalStudents: number;
    markedCount: number;
    presentCount: number;
    completedCount: number;
    absentCount: number;
    staffCheckins: number;
    recent: Array<{
      id: string;
      name: string;
      className: string | null;
      checkInAt: string | null;
      checkOutAt: string | null;
      status: 'IN' | 'OUT' | 'ABSENT';
    }>;
  };
}

const paymentTone = (status: string) =>
  status === 'CONFIRMED' ? 'emerald' : status === 'PENDING' ? 'amber' : status === 'REJECTED' ? 'rose' : 'ink';

const attendanceTone = (status: string) =>
  status === 'OUT' ? 'emerald' : status === 'IN' ? 'sky' : 'rose';

const timeOf = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

const statusTitle = (keys: string[], hasFinance: boolean, hasAttendance: boolean) => {
  const hasBursar = keys.includes('BURSAR');
  const hasSecretary = keys.includes('SECRETARY');
  if (hasFinance && hasAttendance) {
    if (hasBursar && hasSecretary) return 'Bursar & Secretary workspace';
    if (hasBursar) return 'Bursar workspace';
    if (hasSecretary) return 'Secretary workspace';
    return 'Payments & Attendance workspace';
  }
  if (hasFinance) return hasBursar ? 'Bursar workspace' : 'Payments workspace';
  if (hasAttendance) return hasSecretary ? 'Secretary workspace' : 'Attendance workspace';
  return 'Member dashboard';
};

export const MemberDashboardPage = () => {
  const { user } = useAuth();
  const overview = useQuery({
    // Re-evaluate whenever the owner's effective access/locks change.
    queryKey: [
      'member-dashboard',
      user?.id,
      user?.pageAccess?.['admin.dashboard'],
      user?.pageAccess?.['admin.finance.payments'],
      user?.pageAccess?.['admin.attendance'],
    ],
    queryFn: async () => (await apiGet<MemberOverview>('/dashboard/member')).data,
    staleTime: 60_000,
  });
  const data = overview.data;
  const keys = data?.keys ?? [];
  const finance = data?.finance;
  const attendance = data?.attendance;
  const hasWorkspace = Boolean(finance || attendance);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Member workspace"
        title={data ? statusTitle(keys, Boolean(finance), Boolean(attendance)) : 'Member dashboard'}
        text={
          finance && attendance
            ? 'Your account has both Bursar and Secretary access. Use the shortcuts below to open your assigned workspaces.'
            : finance
              ? 'Record school payments and track your bursary submissions. Payments count once an administrator approves them.'
              : attendance
                ? 'Monitor today’s attendance and manage the daily attendance register.'
                : 'This workspace is shaped by the member status assigned to your account.'
        }
        actions={
          data?.statusNames.length ? (
            <div className="flex flex-wrap gap-1.5">
              {data.statusNames.map((name) => (
                <Pill key={name} tone={/bursar/i.test(name) ? 'amber' : /secretary/i.test(name) ? 'sky' : 'ink'}>
                  {name}
                </Pill>
              ))}
            </div>
          ) : undefined
        }
      />

      {overview.isPending ? (
        <LoadingSkeleton rows={6} />
      ) : overview.isError || !data ? (
        <ErrorState message="Could not load your member workspace" onRetry={() => overview.refetch()} />
      ) : !keys.length && !hasWorkspace ? (
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <ShieldAlert size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink">
                {data.hasStatus ? 'No extra pages enabled for this status yet' : 'No member status assigned yet'}
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                {data.hasStatus
                  ? `Your account currently holds: ${data.statusNames.join(', ')}. Only Bursar and Secretary statuses unlock extra pages right now — your access is limited to this dashboard.`
                  : 'Ask a school administrator to assign you a Bursar or Secretary status under Members → Statuses. Until then, your account only has access to this dashboard.'}
              </p>
              <div className="mt-4 rounded border border-line bg-cream px-4 py-3 text-xs leading-relaxed text-muted">
                <p><strong className="text-ink">BURSAR:</strong> Dashboard + Payments &amp; Transactions</p>
                <p className="mt-1"><strong className="text-ink">SECRETARY:</strong> Dashboard + Attendance</p>
              </div>
            </div>
          </div>
        </Card>
      ) : !hasWorkspace ? (
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <ShieldAlert size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink">
                Your member pages are currently restricted
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                Your status normally unlocks a member workspace, but the school owner has disabled or
                locked those pages for your account. Contact the school owner if you expect access.
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <>
          {finance && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-900 text-lime-accent">
                    <Wallet size={17} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-ink">Bursary overview</h2>
                    <p className="text-xs text-muted">{finance.session} · {finance.term}</p>
                  </div>
                </div>
                <Link
                  to={ROUTES.adminFinance}
                  className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700"
                >
                  Open Payments &amp; Transactions <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile
                  label="Collected this term"
                  value={formatNaira(finance.collectedKobo)}
                  hint={`${finance.session} · ${finance.term}`}
                />
                <StatTile
                  label="Payments recorded by me"
                  value={String(finance.myPaymentsCount)}
                  hint="This session and term"
                />
                <StatTile
                  label="Awaiting admin approval"
                  value={String(finance.pendingApprovals)}
                  hint="School-wide pending submissions"
                />
                <StatTile
                  label="Member status"
                  value={data.statusNames[0] ?? 'Member'}
                  hint="Payments & Transactions access"
                />
              </div>

              <Card>
                <CardHead
                  title="My recent payment entries"
                  sub="Latest payments recorded by your account. Pending entries count once an administrator approves them."
                  link={{ to: ROUTES.adminFinance, label: 'Record a payment' }}
                />
                {finance.recentPayments.length === 0 ? (
                  <div className="p-5">
                    <EmptyState message="You have not recorded any payments yet. Open Payments & Transactions to record one." />
                  </div>
                ) : (
                  <TableWrap>
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead>
                        <tr>
                          <Th>Student</Th>
                          <Th>Receipt</Th>
                          <Th>Amount</Th>
                          <Th>Method</Th>
                          <Th>Status</Th>
                          <Th>Date</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {finance.recentPayments.map((payment) => (
                          <tr key={payment.id}>
                            <Td className="font-bold">{payment.studentName}</Td>
                            <Td className="font-mono text-xs">{payment.receiptNo}</Td>
                            <Td className={payment.amountKobo < 0 ? 'font-bold text-rose-700' : 'font-bold text-brand-700'}>
                              {formatNaira(payment.amountKobo)}
                            </Td>
                            <Td>{payment.method}</Td>
                            <Td><Pill tone={paymentTone(payment.status)}>{payment.status}</Pill></Td>
                            <Td className="text-xs text-muted">{new Date(payment.paidAt).toLocaleDateString()}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </Card>
            </section>
          )}

          {attendance && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-900 text-lime-accent">
                    <CalendarCheck size={17} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-ink">Attendance overview</h2>
                    <p className="text-xs text-muted">Today · {attendance.date}</p>
                  </div>
                </div>
                <Link
                  to={ROUTES.adminAttendance}
                  className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700"
                >
                  Open Attendance Register <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile label="Active students" value={attendance.totalStudents.toLocaleString()} hint="Enrolled pupils" />
                <StatTile
                  label="Marked today"
                  value={attendance.markedCount.toLocaleString()}
                  hint={`${attendance.completedCount} checked out`}
                />
                <StatTile label="Checked in" value={attendance.presentCount.toLocaleString()} hint="Students present today" />
                <StatTile label="Staff check-ins" value={attendance.staffCheckins.toLocaleString()} hint="Today" />
              </div>

              <Card>
                <CardHead
                  title="Recent attendance activity"
                  sub="Latest pupil attendance marks recorded today."
                  link={{ to: ROUTES.adminAttendance, label: 'Open register' }}
                />
                {attendance.recent.length === 0 ? (
                  <div className="p-5">
                    <EmptyState message="No pupil attendance has been marked today yet." />
                  </div>
                ) : (
                  <TableWrap>
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead>
                        <tr>
                          <Th>Student</Th>
                          <Th>Class</Th>
                          <Th>Check-in</Th>
                          <Th>Check-out</Th>
                          <Th>Status</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendance.recent.map((row) => (
                          <tr key={row.id}>
                            <Td className="font-bold">{row.name}</Td>
                            <Td>{row.className ?? '—'}</Td>
                            <Td>{timeOf(row.checkInAt)}</Td>
                            <Td>{timeOf(row.checkOutAt)}</Td>
                            <Td><Pill tone={attendanceTone(row.status)}>{row.status}</Pill></Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
                <p className="flex items-center gap-2 border-t border-line bg-brand-50/60 px-5 py-3 text-xs text-muted">
                  <BadgeCheck size={13} aria-hidden="true" />
                  {attendance.absentCount} active student{attendance.absentCount === 1 ? '' : 's'} not marked yet today.
                </p>
              </Card>
            </section>
          )}
        </>
      )}
    </div>
  );
};
