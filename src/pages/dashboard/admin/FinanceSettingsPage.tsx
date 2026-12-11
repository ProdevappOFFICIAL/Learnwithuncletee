import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Rocket } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Modal, PageHeader, Pill, TableWrap, Td, Th } from '@/components/dashboard/DashboardUI';
import { apiGet, apiPost, apiPut, formatNaira } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';

type FeeSchedule = {
  id: string;
  session: string;
  term: string;
  classId?: string | null;
  class?: { id: string; name: string } | null;
  category: string;
  amountKobo: number;
  description?: string | null;
  active: boolean;
};

const input = 'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';
const empty = {
  classId: '',
  category: 'SCHOOL_FEE',
  amountNaira: '',
  description: '',
  active: true,
};

export const FinanceSettingsPage = () => {
  const qc = useQueryClient();
  const academic = useAcademicSettings();
  const [session, setSession] = useState('');
  const [term, setTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FeeSchedule | null>(null);
  const [form, setForm] = useState(empty);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session && academic.data?.data.session) setSession(academic.data.data.session);
    if (!term && academic.data?.data.term) setTerm(academic.data.data.term);
  }, [academic.data?.data.session, academic.data?.data.term, session, term]);

  const classes = useQuery({
    queryKey: ['finance-settings-classes'],
    queryFn: async () => (await apiGet<Array<{ id: string; name: string }>>('/classes', { limit: 200 })).data,
    staleTime: 5 * 60_000,
  });

  const schedules = useQuery({
    queryKey: ['finance-fee-schedules', session, term],
    queryFn: async () => (await apiGet<FeeSchedule[]>('/finance/fee-schedules', { session, term })).data,
    enabled: Boolean(session && term),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ ...empty, classId: '', category: 'SCHOOL_FEE' });
    setNotice(null);
    setModalOpen(true);
  };

  const openEdit = (schedule: FeeSchedule) => {
    setEditing(schedule);
    setForm({
      classId: schedule.classId ?? '',
      category: schedule.category,
      amountNaira: String(schedule.amountKobo / 100),
      description: schedule.description ?? '',
      active: schedule.active,
    });
    setNotice(null);
    setModalOpen(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const payload = {
        session,
        term,
        classId: form.classId || null,
        category: form.category,
        amountNaira: Number(form.amountNaira),
        description: form.description,
        active: form.active,
      };
      if (editing) await apiPut(`/finance/fee-schedules/${editing.id}`, payload);
      else await apiPost('/finance/fee-schedules', payload);
      setModalOpen(false);
      setNotice(editing ? 'Fee schedule updated and student charges refreshed.' : 'Fee schedule created and student charges generated.');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['finance-fee-schedules'] }),
        qc.invalidateQueries({ queryKey: ['finance-summary'] }),
        qc.invalidateQueries({ queryKey: ['finance-ledger'] }),
        qc.invalidateQueries({ queryKey: ['finance-report'] }),
        qc.invalidateQueries({ queryKey: ['admin-overview'] }),
      ]);
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not save the fee schedule');
    } finally {
      setBusy(false);
    }
  };

  const publish = async (schedule: FeeSchedule) => {
    if (!window.confirm(`Publish ${schedule.category.replaceAll('_', ' ')} for ${schedule.class?.name ?? 'all classes'}? This generates or refreshes charges for active students.`)) return;
    try {
      const response = await apiPost<{ created: number; updated: number }>(`/finance/fee-schedules/${schedule.id}/publish`, {});
      setNotice(`${response.data.created} created · ${response.data.updated} updated student charge(s).`);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['finance-fee-schedules'] }),
        qc.invalidateQueries({ queryKey: ['finance-summary'] }),
        qc.invalidateQueries({ queryKey: ['finance-ledger'] }),
        qc.invalidateQueries({ queryKey: ['finance-report'] }),
        qc.invalidateQueries({ queryKey: ['admin-overview'] }),
      ]);
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not publish the fee schedule');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Finance · Admin only"
        title="Fee Settings"
        text="Set the term fees per class. Bursars can record payments but cannot change these amounts."
        actions={
          <button type="button" onClick={openCreate} className="inline-flex min-h-11 items-center rounded bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
            <Plus size={16} className="mr-2" /> Add fee
          </button>
        }
      />
      {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}

      <Card className="p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Session
            <select value={session} onChange={(event) => setSession(event.target.value)} className={input}>
              {(academic.data?.data.sessionOptions ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Term
            <select value={term} onChange={(event) => setTerm(event.target.value)} className={input}>
              {['First Term', 'Second Term', 'Third Term'].map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        </div>
      </Card>

      <Card>
        <CardHead title="Fee schedule" sub={`${session} · ${term}`} />
        {schedules.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={4} /></div>
        ) : schedules.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load fee schedules" onRetry={() => schedules.refetch()} /></div>
        ) : !schedules.data?.length ? (
          <div className="px-5 py-5"><EmptyState message="No fee schedule for this term. Add the first fee." /></div>
        ) : (
          <TableWrap>
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead><tr><Th>Class</Th><Th>Category</Th><Th>Amount</Th><Th>Description</Th><Th>Status</Th><Th>Action</Th></tr></thead>
              <tbody>
                {schedules.data.map((schedule) => (
                  <tr key={schedule.id}>
                    <Td className="font-semibold">{schedule.class?.name ?? 'All classes'}</Td>
                    <Td>{schedule.category.replaceAll('_', ' ')}</Td>
                    <Td className="font-bold">{formatNaira(schedule.amountKobo)}</Td>
                    <Td>{schedule.description || '—'}</Td>
                    <Td><Pill tone={schedule.active ? 'emerald' : 'amber'}>{schedule.active ? 'Active' : 'Inactive'}</Pill></Td>
                    <Td>
                      <div className="flex flex-wrap gap-3">
                        <button type="button" onClick={() => openEdit(schedule)} className="text-xs font-bold text-brand-700 hover:underline">Edit</button>
                        <button type="button" onClick={() => publish(schedule)} className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"><Rocket size={12} /> Publish</button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit fee' : 'Add fee'}>
        <form onSubmit={save} className="space-y-3">
          <label className="block text-sm font-semibold">Class
            <select value={form.classId} onChange={(event) => setForm({ ...form, classId: event.target.value })} className={input}>
              <option value="">All classes</option>
              {(classes.data ?? []).map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Category
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className={input}>
                <option value="SCHOOL_FEE">School Fee</option>
                <option value="NEW_ENTRY">New Entry</option>
                <option value="APPLICATION_FEE">Application Fee</option>
                <option value="EXAMINATION_FEE">Examination Fee</option>
                <option value="OTHERS">Others</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">Amount (₦)
              <input type="number" min={1} step="0.01" value={form.amountNaira} onChange={(event) => setForm({ ...form, amountNaira: event.target.value })} className={input} required />
            </label>
          </div>
          <label className="block text-sm font-semibold">Description
            <input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={input} />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Active
          </label>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-11 flex-1 rounded border border-line text-sm font-bold text-muted hover:text-ink">Cancel</button>
            <button type="submit" disabled={busy} className="min-h-11 flex-1 rounded bg-brand-500 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">{busy ? 'Saving…' : 'Save fee'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
