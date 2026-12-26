import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, PageHeader, Pill, StatTile, TableWrap, Td, Th } from '@/components/dashboard/DashboardUI';
import { apiGet, formatNaira } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';
import { useAuth } from '@/context/AuthContext';
import { printPaymentReceipt } from '@/lib/receipt';

type Payment = {
  id: string;
  receiptNo: string;
  transactionId: string;
  amountKobo: number;
  category: string;
  method: string;
  paidAt: string;
  status: string;
  description?: string | null;
  session: string;
  term: string;
};

type FeeCharge = {
  id: string;
  category: string;
  amountKobo: number;
  description?: string | null;
  term?: string;
};

type TermSummary = {
  term: string;
  chargedKobo: number;
  paidKobo: number;
  outstandingKobo: number;
  charges?: FeeCharge[];
};

type TransactionsResponse = {
  session: string;
  term: string;
  payments: Payment[];
  charges?: FeeCharge[];
  chargedKobo: number;
  paidKobo: number;
  outstandingKobo: number;
  terms?: TermSummary[];
};

export const StudentTransactionsPage = () => {
  const { user } = useAuth();
  const academic = useAcademicSettings();
  const [session, setSession] = useState('');

  useEffect(() => {
    if (!session && academic.data?.data.session) setSession(academic.data.data.session);
  }, [academic.data?.data.session, session]);

  const transactions = useQuery({
    queryKey: ['student-transactions', session, 'all-terms'],
    queryFn: async () =>
      (await apiGet<TransactionsResponse>('/finance/me/payments', { session, allTerms: true })).data,
    enabled: Boolean(session),
  });

  const payments = transactions.data?.payments ?? [];
  const sessionOptions = academic.data?.data.sessionOptions ?? [];
  const termRows = transactions.data?.terms ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="My Transactions"
        text="Your full session payment history across First, Second and Third Term, including receipts and outstanding balances."
        actions={
          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            Session
            <select
              value={session}
              onChange={(event) => setSession(event.target.value)}
              className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold outline-none focus:border-brand-500"
            >
              {sessionOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
              {session && !sessionOptions.includes(session) && (
                <option value={session}>{session}</option>
              )}
            </select>
          </label>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Total charged" value={formatNaira(transactions.data?.chargedKobo ?? 0)} hint={`${session || 'session'} · all terms`} />
        <StatTile label="Total paid" value={formatNaira(transactions.data?.paidKobo ?? 0)} hint={`${payments.length} transaction(s)`} />
        <StatTile label="Outstanding" value={formatNaira(transactions.data?.outstandingKobo ?? 0)} hint="Across the full session" />
      </div>

      <Card>
        <CardHead title="Term breakdown" sub={`${session || 'Academic session'} · First, Second and Third Term`} />
        {transactions.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={2} /></div>
        ) : transactions.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load your term breakdown" onRetry={() => transactions.refetch()} /></div>
        ) : termRows.length === 0 ? (
          <div className="px-5 py-5"><EmptyState message="No term charges or payments recorded for this session yet." /></div>
        ) : (
          <div className="grid gap-4 px-5 py-5 sm:grid-cols-3">
            {termRows.map((row) => (
              <div key={row.term} className="rounded border border-line bg-cream p-4">
                <p className="font-display text-sm font-extrabold text-ink">{row.term}</p>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Expected</dt>
                    <dd className="font-bold text-ink">{formatNaira(row.chargedKobo)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Paid</dt>
                    <dd className="font-bold text-brand-700">{formatNaira(row.paidKobo)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
                    <dt className="text-muted">Outstanding</dt>
                    <dd className={row.outstandingKobo > 0 ? 'font-bold text-rose-700' : 'font-bold text-brand-700'}>
                      {formatNaira(row.outstandingKobo)}
                    </dd>
                  </div>
                </dl>
                {(row.charges?.length ?? 0) > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                    {(row.charges ?? []).map((charge) => (
                      <span
                        key={charge.id}
                        title={charge.description || charge.category.replaceAll('_', ' ')}
                        className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-800"
                      >
                        {charge.category.replaceAll('_', ' ')}
                        <span className="font-extrabold">{formatNaira(charge.amountKobo)}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardHead title="Payment history" sub={`${session || 'Academic session'} · all terms`} />
        {transactions.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={4} /></div>
        ) : transactions.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load your transactions" onRetry={() => transactions.refetch()} /></div>
        ) : payments.length === 0 ? (
          <div className="px-5 py-5"><EmptyState message="No payments recorded for this session." /></div>
        ) : (
          <TableWrap>
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr><Th>Date</Th><Th>Term</Th><Th>Category</Th><Th>Amount</Th><Th>Method</Th><Th>Receipt</Th><Th>Transaction Ref.</Th><Th>Description</Th><Th>Status</Th><Th>Receipt</Th></tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <Td>{new Date(payment.paidAt).toLocaleDateString()}</Td>
                    <Td className="font-semibold">{payment.term}</Td>
                    <Td>{payment.category.replaceAll('_', ' ')}</Td>
                    <Td className={payment.amountKobo < 0 ? 'font-bold text-rose-700' : 'font-bold text-brand-700'}>{formatNaira(payment.amountKobo)}</Td>
                    <Td>{payment.method}</Td>
                    <Td className="font-mono text-xs">{payment.receiptNo}</Td>
                    <Td className="font-mono text-xs">{payment.transactionId}</Td>
                    <Td>{payment.description || '—'}</Td>
                    <Td><Pill tone={payment.status === 'REVERSED' ? 'rose' : 'emerald'}>{payment.status}</Pill></Td>
                    <Td>
                      <button type="button" onClick={() => printPaymentReceipt(payment, user)} className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline">
                        <Printer size={13} /> Print
                      </button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>
    </div>
  );
};
