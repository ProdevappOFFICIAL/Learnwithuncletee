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

type TransactionsResponse = {
  session: string;
  term: string;
  payments: Payment[];
  chargedKobo: number;
  paidKobo: number;
  outstandingKobo: number;
};

export const StudentTransactionsPage = () => {
  const { user } = useAuth();
  const academic = useAcademicSettings();
  const [session, setSession] = useState('');
  const [term, setTerm] = useState('');

  useEffect(() => {
    if (!session && academic.data?.data.session) setSession(academic.data.data.session);
    if (!term && academic.data?.data.term) setTerm(academic.data.data.term);
  }, [academic.data?.data.session, academic.data?.data.term, session, term]);

  const transactions = useQuery({
    queryKey: ['student-transactions', session, term],
    queryFn: async () => (await apiGet<TransactionsResponse>('/finance/me/payments', { session, term })).data,
    enabled: Boolean(session && term),
  });

  const payments = transactions.data?.payments ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="My Transactions"
        text="Your payment history, receipts and outstanding balance."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Total charged" value={formatNaira(transactions.data?.chargedKobo ?? 0)} hint={`${session} · ${term}`} />
        <StatTile label="Total paid" value={formatNaira(transactions.data?.paidKobo ?? 0)} hint={`${payments.length} transaction(s)`} />
        <StatTile label="Outstanding" value={formatNaira(transactions.data?.outstandingKobo ?? 0)} hint="Contact the bursary if this looks wrong" />
      </div>

      <Card>
        <CardHead title="Payment history" sub={`${session} · ${term}`} />
        {transactions.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={4} /></div>
        ) : transactions.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load your transactions" onRetry={() => transactions.refetch()} /></div>
        ) : payments.length === 0 ? (
          <div className="px-5 py-5"><EmptyState message="No payments recorded for this term." /></div>
        ) : (
          <TableWrap>
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr><Th>Date</Th><Th>Category</Th><Th>Amount</Th><Th>Method</Th><Th>Receipt</Th><Th>Transaction Ref.</Th><Th>Description</Th><Th>Status</Th><Th>Receipt</Th></tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <Td>{new Date(payment.paidAt).toLocaleDateString()}</Td>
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
