import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Plus, Rocket, Search, Trash2, Users } from 'lucide-react';
import {
  Card,
  CardHead,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Pill,
  TableWrap,
  Td,
  Th,
} from '@/components/dashboard/DashboardUI';
import { apiGet, apiPost, apiPut, formatNaira } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';

interface FeeItem {
  id?: string;
  category: string;
  amountKobo: number;
  description?: string | null;
  active: boolean;
}

interface FeeGroup {
  id: string;
  session: string;
  term: string;
  classId?: string | null;
  class?: { id: string; name: string } | null;
  title?: string | null;
  targetAllStudents: boolean;
  targetStudentIds: string[];
  targetStudents: Array<{ id: string; name: string; admissionNumber?: string; className?: string }>;
  items: FeeItem[];
  totalKobo: number;
  createdAt: string;
  updatedAt: string;
}

interface EligibleStudent {
  id: string;
  name: string;
  email: string;
  classId?: string | null;
  className?: string;
  admissionNumber?: string;
}

interface FeeItemForm {
  id?: string;
  category: string;
  amountNaira: string;
  description: string;
  active: boolean;
}

const CATEGORIES = [
  { value: 'SCHOOL_FEE', label: 'School Fee' },
  { value: 'NEW_ENTRY', label: 'New Entry' },
  { value: 'APPLICATION_FEE', label: 'Application Fee' },
  { value: 'EXAMINATION_FEE', label: 'Examination Fee' },
  { value: 'OTHERS', label: 'Others' },
];

const emptyItem = (): FeeItemForm => ({
  category: 'SCHOOL_FEE',
  amountNaira: '',
  description: '',
  active: true,
});

const input =
  'mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const FinanceSettingsPage = () => {
  const qc = useQueryClient();
  const academic = useAcademicSettings();
  const [session, setSession] = useState('');
  const [term, setTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FeeGroup | null>(null);
  const [classId, setClassId] = useState('');
  const [title, setTitle] = useState('');
  const [items, setItems] = useState<FeeItemForm[]>([emptyItem()]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [selectionTouched, setSelectionTouched] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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

  const groups = useQuery({
    queryKey: ['finance-fee-groups', session, term],
    queryFn: async () =>
      (await apiGet<FeeGroup[]>('/finance/fee-groups', { session, term })).data,
    enabled: Boolean(session && term),
  });

  const eligibleStudents = useQuery({
    queryKey: ['finance-fee-group-students', classId],
    queryFn: async () =>
      (
        await apiGet<EligibleStudent[]>('/finance/fee-groups/eligible-students', {
          ...(classId ? { classId } : {}),
        })
      ).data,
    enabled: modalOpen,
  });

  const allStudents = eligibleStudents.data ?? [];

  useEffect(() => {
    if (!modalOpen || selectionTouched || eligibleStudents.isPending) return;
    if (editing && !editing.targetAllStudents) {
      const available = new Set(allStudents.map((student) => student.id));
      setSelectedStudentIds(editing.targetStudentIds.filter((id) => available.has(id)));
    } else {
      setSelectedStudentIds(allStudents.map((student) => student.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, selectionTouched, eligibleStudents.data, eligibleStudents.isPending, editing]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return allStudents;
    return allStudents.filter((student) =>
      [student.name, student.email, student.admissionNumber ?? '', student.className ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [allStudents, studentSearch]);

  const allSelected = allStudents.length > 0 && selectedStudentIds.length === allStudents.length;

  const refreshFinance = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['finance-fee-groups'] }),
      qc.invalidateQueries({ queryKey: ['finance-fee-schedules'] }),
      qc.invalidateQueries({ queryKey: ['finance-summary'] }),
      qc.invalidateQueries({ queryKey: ['finance-ledger'] }),
      qc.invalidateQueries({ queryKey: ['finance-report'] }),
      qc.invalidateQueries({ queryKey: ['admin-overview'] }),
    ]);
  };

  const openCreate = () => {
    setEditing(null);
    setClassId('');
    setTitle('');
    setItems([emptyItem()]);
    setSelectedStudentIds([]);
    setSelectionTouched(false);
    setStudentSearch('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (group: FeeGroup) => {
    setEditing(group);
    setClassId(group.classId ?? '');
    setTitle(group.title ?? '');
    setItems(
      group.items.length
        ? group.items.map((item) => ({
            id: item.id,
            category: item.category,
            amountNaira: String(item.amountKobo / 100),
            description: item.description ?? '',
            active: item.active,
          }))
        : [emptyItem()],
    );
    setSelectedStudentIds([]);
    setSelectionTouched(false);
    setStudentSearch('');
    setError(null);
    setModalOpen(true);
  };

  const changeClass = (value: string) => {
    setClassId(value);
    setSelectionTouched(false);
    setSelectedStudentIds([]);
    setStudentSearch('');
  };

  const toggleStudent = (id: string) => {
    setSelectionTouched(true);
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id],
    );
  };

  const selectAllVisible = () => {
    setSelectionTouched(true);
    setSelectedStudentIds((prev) => [
      ...new Set([...prev, ...filteredStudents.map((student) => student.id)]),
    ]);
  };

  const clearVisible = () => {
    setSelectionTouched(true);
    const visible = new Set(filteredStudents.map((student) => student.id));
    setSelectedStudentIds((prev) => prev.filter((id) => !visible.has(id)));
  };

  const selectAll = () => {
    setSelectionTouched(true);
    setSelectedStudentIds(allStudents.map((student) => student.id));
  };

  const clearAll = () => {
    setSelectionTouched(true);
    setSelectedStudentIds([]);
  };

  const updateItem = (index: number, patch: Partial<FeeItemForm>) => {
    setItems((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  const addItem = () => setItems((prev) => [...prev, emptyItem()]);
  const removeItem = (index: number) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!items.length) {
      setError('Add at least one fee item.');
      return;
    }
    if (items.some((item) => !item.amountNaira || Number(item.amountNaira) <= 0)) {
      setError('Every fee item needs a positive amount.');
      return;
    }
    if (!allSelected && selectedStudentIds.length === 0) {
      setError('Select at least one student to pay this fee.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        session,
        term,
        classId: classId || null,
        title: title.trim() || undefined,
        targetAllStudents: allSelected,
        studentIds: allSelected ? undefined : selectedStudentIds,
        items: items.map((item) => ({
          ...(item.id ? { id: item.id } : {}),
          category: item.category,
          amountNaira: Number(item.amountNaira),
          description: item.description.trim(),
          active: item.active,
        })),
      };
      if (editing) await apiPut(`/finance/fee-groups/${editing.id}`, payload);
      else await apiPost('/finance/fee-groups', payload);
      setModalOpen(false);
      setNotice(
        editing
          ? 'Fee group updated and student charges refreshed.'
          : 'Fee group created and student charges generated.',
      );
      await refreshFinance();
    } catch (err: any) {
      setError(err?.message ?? 'Could not save the fee group');
    } finally {
      setBusy(false);
    }
  };

  const publish = async (group: FeeGroup) => {
    if (
      !window.confirm(
        `Publish ${group.title || `${group.items.length} fee item(s)`} for ${group.class?.name ?? 'all classes'}? This generates or refreshes charges for the selected students.`,
      )
    ) {
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const response = await apiPost<{ created: number; updated: number }>(
        `/finance/fee-groups/${group.id}/publish`,
        {},
      );
      setNotice(
        `${response.data.created} charge(s) created · ${response.data.updated} charge(s) updated.`,
      );
      await refreshFinance();
    } catch (err: any) {
      setError(err?.message ?? 'Could not publish the fee group');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Finance · Admin only"
        title="Fee Settings"
        text="Group multiple fees per class, choose exactly which students pay, and publish charges to the ledger."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-11 items-center rounded bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
          >
            <Plus size={16} className="mr-2" /> Add fee
          </button>
        }
      />
      {notice && (
        <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <Card className="p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Session
            <select value={session} onChange={(event) => setSession(event.target.value)} className={input}>
              {(academic.data?.data.sessionOptions ?? []).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Term
            <select value={term} onChange={(event) => setTerm(event.target.value)} className={input}>
              {['First Term', 'Second Term', 'Third Term'].map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <Card>
        <CardHead
          title="Fee schedule"
          sub={`${session || 'Session'} · ${term || 'Term'} · grouped by class`}
        />
        {groups.isPending ? (
          <div className="px-5 py-5">
            <LoadingSkeleton rows={4} />
          </div>
        ) : groups.isError ? (
          <div className="px-5 py-5">
            <ErrorState message="Could not load fee groups" onRetry={() => groups.refetch()} />
          </div>
        ) : !groups.data?.length ? (
          <div className="px-5 py-5">
            <EmptyState message="No fee group for this term. Add the first fees." />
          </div>
        ) : (
          <TableWrap>
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr>
                  <Th>Class</Th>
                  <Th>Fees</Th>
                  <Th>Payers</Th>
                  <Th>Total</Th>
                  <Th>Status</Th>
                  <Th>Action</Th>
                </tr>
              </thead>
              <tbody>
                {groups.data.map((group) => {
                  const activeItems = group.items.filter((item) => item.active);
                  return (
                    <tr key={group.id} className="align-top">
                      <Td className="font-semibold">
                        {group.class?.name ?? 'All classes'}
                        {group.title && (
                          <span className="block text-xs font-medium text-muted">{group.title}</span>
                        )}
                      </Td>
                      <Td>
                        <div className="flex max-w-xl flex-wrap gap-1.5">
                          {group.items.map((item) => (
                            <span
                              key={item.id}
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                                item.active
                                  ? 'border-brand-200 bg-brand-50 text-brand-800'
                                  : 'border-line bg-cream text-muted line-through'
                              }`}
                            >
                              {item.category.replaceAll('_', ' ')}
                              <span className="font-extrabold">{formatNaira(item.amountKobo)}</span>
                            </span>
                          ))}
                        </div>
                      </Td>
                      <Td>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-ink">
                          <Users size={13} aria-hidden="true" />
                          {group.targetAllStudents
                            ? 'All students'
                            : `${group.targetStudentIds.length} selected`}
                        </span>
                        {!group.targetAllStudents && group.targetStudents.length > 0 && (
                          <span className="mt-1 block max-w-[180px] truncate text-[10px] text-muted">
                            {group.targetStudents.map((student) => student.name).join(', ')}
                          </span>
                        )}
                      </Td>
                      <Td className="font-bold">{formatNaira(group.totalKobo)}</Td>
                      <Td>
                        <Pill tone={activeItems.length ? 'emerald' : 'amber'}>
                          {activeItems.length ? `${activeItems.length} active` : 'Inactive'}
                        </Pill>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => openEdit(group)}
                            className="text-xs font-bold text-brand-700 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void publish(group)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                          >
                            <Rocket size={12} /> Publish
                          </button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit fee group' : 'Add fees'}
        size="xl"
      >
        <form onSubmit={save} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-semibold">
              Class
              <select
                value={classId}
                onChange={(event) => changeClass(event.target.value)}
                className={input}
              >
                <option value="">All classes</option>
                {(classes.data ?? []).map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Group title <span className="font-normal text-muted">(optional)</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. JSS 1 First Term Fees"
                className={input}
              />
            </label>
          </div>

          <section>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">
                  Fee items
                </p>
                <p className="text-xs text-muted">
                  These appear as fee chips in the schedule, ledger and student pages.
                </p>
              </div>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex min-h-9 items-center rounded border border-line px-3 text-xs font-bold text-brand-700 hover:border-brand-500"
              >
                <Plus size={13} className="mr-1" /> Add another fee
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {items.map((item, index) => (
                <div
                  key={item.id ?? `new-${index}`}
                  className="grid gap-2 rounded border border-line bg-cream/60 p-3 md:grid-cols-[1fr_160px_1fr_auto]"
                >
                  <label className="block text-xs font-bold text-muted">
                    Category
                    <select
                      value={item.category}
                      onChange={(event) => updateItem(index, { category: event.target.value })}
                      className={input}
                    >
                      {CATEGORIES.map((category) => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-bold text-muted">
                    Amount (₦)
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      required
                      value={item.amountNaira}
                      onChange={(event) => updateItem(index, { amountNaira: event.target.value })}
                      className={input}
                    />
                  </label>
                  <label className="block text-xs font-bold text-muted">
                    Description
                    <input
                      value={item.description}
                      onChange={(event) => updateItem(index, { description: event.target.value })}
                      className={input}
                    />
                  </label>
                  <div className="flex items-end gap-2 pb-1">
                    <label className="inline-flex items-center gap-1 text-xs font-bold text-muted">
                      <input
                        type="checkbox"
                        checked={item.active}
                        onChange={(event) => updateItem(index, { active: event.target.checked })}
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      disabled={items.length === 1}
                      aria-label="Remove fee item"
                      className="flex h-10 w-10 items-center justify-center rounded border border-line text-muted hover:border-rose-300 hover:text-rose-700 disabled:opacity-40"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">
                  Students required to pay
                </p>
                <p className="text-xs text-muted">
                  Unchecked students will not be charged and will show no outstanding balance for
                  these fees.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-800">
                  {selectedStudentIds.length} of {allStudents.length} selected
                </span>
                <button
                  type="button"
                  onClick={selectAll}
                  className="min-h-8 rounded border border-line px-2.5 hover:border-brand-500"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="min-h-8 rounded border border-line px-2.5 text-muted hover:border-rose-300 hover:text-rose-700"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="mt-3 rounded border border-line">
              <div className="flex flex-wrap items-center gap-2 border-b border-line bg-cream/70 px-3 py-2">
                <label className="relative min-w-[220px] flex-1">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    value={studentSearch}
                    onChange={(event) => setStudentSearch(event.target.value)}
                    placeholder="Filter by name, admission no, class or email…"
                    className="min-h-10 w-full rounded border border-line bg-white pl-8 pr-3 text-sm outline-none focus:border-brand-500"
                  />
                </label>
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="inline-flex min-h-9 items-center gap-1 rounded border border-line bg-white px-2.5 text-[11px] font-bold text-brand-700 hover:border-brand-500"
                >
                  <CheckSquare size={13} /> Select shown
                </button>
                <button
                  type="button"
                  onClick={clearVisible}
                  className="min-h-9 rounded border border-line bg-white px-2.5 text-[11px] font-bold text-muted hover:border-rose-300 hover:text-rose-700"
                >
                  Clear shown
                </button>
              </div>
              {eligibleStudents.isPending ? (
                <div className="p-4">
                  <LoadingSkeleton rows={2} />
                </div>
              ) : eligibleStudents.isError ? (
                <div className="p-4">
                  <ErrorState
                    message="Could not load students"
                    onRetry={() => eligibleStudents.refetch()}
                  />
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="p-4">
                  <EmptyState message="No students match this filter." />
                </div>
              ) : (
                <ul className="max-h-64 divide-y divide-line overflow-y-auto">
                  {filteredStudents.map((student) => {
                    const checked = selectedStudentIds.includes(student.id);
                    return (
                      <li key={student.id}>
                        <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-brand-50/50">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStudent(student.id)}
                            className="h-4 w-4 accent-brand-700"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-ink">
                              {student.name}
                            </span>
                            <span className="block truncate text-[11px] text-muted">
                              {student.admissionNumber || student.email}
                              {student.className ? ` · ${student.className}` : ''}
                            </span>
                          </span>
                          {checked ? <Pill tone="emerald">Paying</Pill> : <Pill tone="ink">Excluded</Pill>}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-11 flex-1 rounded border border-line text-sm font-bold text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 flex-1 rounded bg-brand-500 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? 'Saving…' : 'Save fee group'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
