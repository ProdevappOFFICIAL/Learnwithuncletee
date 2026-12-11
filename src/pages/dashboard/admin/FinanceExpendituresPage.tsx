import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Modal, PageHeader, Pill, TableWrap, Td, Th } from '@/components/dashboard/DashboardUI';
import { UploadButton } from '@/lib/uploadthing';
import { apiDelete, apiGet, apiPost, formatNaira } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

type Expense = {
  id: string;
  description: string;
  amountKobo: number;
  spentAt: string;
  category: string;
  beneficiary?: string | null;
  evidenceUrl?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  isConfidential: boolean;
  recordedById: string;
  rejectionReason?: string | null;
};

const input = 'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';
const empty = {
  description: '',
  amountNaira: '',
  spentAt: new Date().toISOString().slice(0, 10),
  category: 'UTILITIES',
  beneficiary: '',
  evidenceUrl: '',
  isConfidential: false,
};

export const FinanceExpendituresPage = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const canApprove = user?.role === 'ADMIN' || user?.role === 'OWNER';
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const expenses = useQuery({
    queryKey: ['finance-expenditures', status, query],
    queryFn: async () => (await apiGet<Expense[]>('/finance/expenditures', { status: status || undefined, search: query || undefined })).data,
  });

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await apiPost('/finance/expenditures', {
        ...form,
        amountNaira: Number(form.amountNaira),
      });
      setModalOpen(false);
      setForm(empty);
      setNotice('Expenditure recorded and sent for approval.');
      await qc.invalidateQueries({ queryKey: ['finance-expenditures'] });
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not record the expenditure');
    } finally {
      setBusy(false);
    }
  };

  const decide = async (expense: Expense, decision: 'approve' | 'reject') => {
    const reason = decision === 'reject' ? window.prompt('Reason for rejection') ?? '' : undefined;
    try {
      await apiPost(`/finance/expenditures/${expense.id}/${decision}`, { reason });
      setNotice(`Expense ${decision === 'approve' ? 'approved' : 'rejected'}.`);
      await qc.invalidateQueries({ queryKey: ['finance-expenditures'] });
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not update the expenditure');
    }
  };

  const remove = async (expense: Expense) => {
    if (!window.confirm(`Delete expenditure "${expense.description}" of ${formatNaira(expense.amountKobo)}? This cannot be undone.`)) return;
    try {
      await apiDelete(`/finance/expenditures/${expense.id}`);
      setNotice('Expenditure deleted.');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['finance-expenditures'] }),
        qc.invalidateQueries({ queryKey: ['finance-report'] }),
        qc.invalidateQueries({ queryKey: ['admin-overview'] }),
      ]);
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not delete the expenditure');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Finance"
        title="Expenditures"
        text="Money leaving the school, with beneficiary details, evidence and approval status."
        actions={
          <button type="button" onClick={() => { setForm(empty); setNotice(null); setModalOpen(true); }} className="inline-flex min-h-11 items-center rounded bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
            <Plus size={16} className="mr-2" /> Record expenditure
          </button>
        }
      />
      {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}

      <Card>
        <CardHead title="Expenditure register" sub="Approved and pending expenses" />
        <form className="flex flex-wrap gap-2 border-b border-line px-5 py-4" onSubmit={(event) => { event.preventDefault(); setQuery(search); }}>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold" aria-label="Expense status">
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Description or beneficiary…" className="min-h-11 w-full max-w-xs rounded border border-line px-3 text-sm outline-none focus:border-brand-500" />
          <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">Search</button>
        </form>

        {expenses.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={4} /></div>
        ) : expenses.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load expenditures" onRetry={() => expenses.refetch()} /></div>
        ) : !expenses.data?.length ? (
          <div className="px-5 py-5"><EmptyState message="No expenditures recorded yet." /></div>
        ) : (
          <TableWrap>
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Description</Th>
                  <Th>Category</Th>
                  <Th>Beneficiary</Th>
                  <Th>Amount</Th>
                  <Th>Evidence</Th>
                  <Th>Status</Th>
                  <Th>Approval / Actions</Th>
                </tr>
              </thead>
              <tbody>
                {expenses.data.map((expense) => (
                  <tr key={expense.id}>
                    <Td>{new Date(expense.spentAt).toLocaleDateString()}</Td>
                    <Td className="font-semibold">{expense.description}{expense.isConfidential && <Pill tone="rose">Confidential</Pill>}</Td>
                    <Td>{expense.category}</Td>
                    <Td>{expense.beneficiary || '—'}</Td>
                    <Td className="font-bold">{formatNaira(expense.amountKobo)}</Td>
                    <Td>{expense.evidenceUrl ? <a href={expense.evidenceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand-700 underline">View</a> : '—'}</Td>
                    <Td><Pill tone={expense.status === 'APPROVED' ? 'emerald' : expense.status === 'REJECTED' ? 'rose' : 'amber'}>{expense.status}</Pill></Td>
                    <Td>
                      <div className="flex flex-wrap items-center gap-3">
                        {canApprove && expense.status === 'PENDING' && (
                          <>
                            <button type="button" onClick={() => decide(expense, 'approve')} className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"><Check size={13} /> Approve</button>
                            <button type="button" onClick={() => decide(expense, 'reject')} className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 hover:underline"><X size={13} /> Reject</button>
                          </>
                        )}
                        {canApprove && (
                          <button type="button" onClick={() => remove(expense)} className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 hover:underline"><Trash2 size={13} /> Delete</button>
                        )}
                        {expense.status !== 'PENDING' && expense.rejectionReason && (
                          <span className="text-xs text-muted">{expense.rejectionReason}</span>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record expenditure">
        <form onSubmit={save} className="space-y-3">
          <label className="block text-sm font-semibold">Description
            <input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={input} required />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Amount (₦)
              <input type="number" min={1} step="0.01" value={form.amountNaira} onChange={(event) => setForm({ ...form, amountNaira: event.target.value })} className={input} required />
            </label>
            <label className="block text-sm font-semibold">Date
              <input type="date" value={form.spentAt} onChange={(event) => setForm({ ...form, spentAt: event.target.value })} className={input} required />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Category
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className={input}>
                {['SALARIES', 'UTILITIES', 'MAINTENANCE', 'SUPPLIES', 'TRANSPORT', 'EVENTS', 'OTHER'].map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Beneficiary / supplier
              <input value={form.beneficiary} onChange={(event) => setForm({ ...form, beneficiary: event.target.value })} className={input} />
            </label>
          </div>
          <label className="block text-sm font-semibold">Supporting evidence
            <div className="mt-2">
              <UploadButton
                endpoint="financeReceiptUploader"
                accept=".pdf,image/png,image/jpeg"
                label={form.evidenceUrl ? 'Replace evidence' : 'Upload receipt'}
                onClientUploadComplete={(files) => {
                  const url = files?.[0]?.ufsUrl;
                  if (url) setForm((current) => ({ ...current, evidenceUrl: url }));
                }}
              />
              {form.evidenceUrl && <span className="mt-1 block truncate text-xs text-brand-700">{form.evidenceUrl}</span>}
            </div>
          </label>
          {canApprove && (
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.isConfidential} onChange={(event) => setForm({ ...form, isConfidential: event.target.checked })} />
              Confidential / salaries
            </label>
          )}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-11 flex-1 rounded border border-line text-sm font-bold text-muted hover:text-ink">Cancel</button>
            <button type="submit" disabled={busy} className="min-h-11 flex-1 rounded bg-brand-500 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">{busy ? 'Saving…' : 'Submit for approval'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
