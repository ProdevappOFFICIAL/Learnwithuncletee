import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, ChevronDown, ChevronRight, Download, Pencil, Plus, Printer, ReceiptText, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import {
  Card,
  CardHead,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Modal,
  Pagination,
  Pill,
  StatTile,
  TableWrap,
  Td,
  Th,
} from '@/components/dashboard/DashboardUI';
import { API_BASE, apiDelete, apiGet, apiPatch, apiPost, formatNaira, tokenStore } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';
import { printPaymentReceipt } from '@/lib/receipt';
import { useAuth } from '@/context/AuthContext';
import { ROUTES } from '@/routes/paths';

type Payment = {
  id: string;
  receiptNo: string;
  transactionId: string;
  amountKobo: number;
  category: string;
  method: string;
  paidAt: string;
  status: string;
  rejectionReason?: string | null;
  description?: string | null;
  session: string;
  term: string;
};

type PaymentRequest = Payment & {
  recordedByName?: string;
  student?: {
    id: string;
    user_name: string;
    student?: { studentCode?: string } | null;
    class?: { name?: string } | null;
  } | null;
};

type LedgerRow = {
  id: string;
  studentId: string;
  admissionNumber: string;
  name: string;
  classId?: string | null;
  className: string;
  chargedKobo: number;
  paidKobo: number;
  outstandingKobo: number;
  charges?: Array<{
    id: string;
    category: string;
    amountKobo: number;
    description?: string | null;
    feeScheduleId?: string | null;
  }>;
  payments: Payment[];
};

type LedgerResponse = {
  session: string;
  term: string;
  rows: LedgerRow[];
  meta: { total: number; page: number; limit: number };
};

type StudentOption = {
  id: string;
  user_name: string;
  user_email: string;
  classId?: string | null;
  class?: { id: string; name: string } | null;
  student?: { studentCode?: string; className?: string } | null;
};

type Summary = {
  chargedKobo: number;
  collectedKobo: number;
  outstandingKobo: number;
  students: number;
  feeSchedules?: number;
};

type ReversalRequest = {
  id: string;
  reason: string;
  status: string;
  createdAt: string;
  payment?: {
    receiptNo: string;
    amountKobo: number;
    student?: { user_name: string } | null;
  } | null;
};

const input = 'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';
const money = formatNaira;

const emptyForm = {
  studentId: '',
  session: '',
  term: '',
  category: 'SCHOOL_FEE',
  method: 'TRANSFER',
  amountNaira: '',
  paidAt: new Date().toISOString().slice(0, 10),
  description: '',
};

export const FinancePaymentsPage = () => {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusPaymentId = searchParams.get('focus') ?? '';
  const { user } = useAuth();
  const canApprove = user?.role === 'ADMIN' || user?.role === 'OWNER';
  const academic = useAcademicSettings();
  const [session, setSession] = useState('');
  const [term, setTerm] = useState('');
  const [classId, setClassId] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [studentClassId, setStudentClassId] = useState('');
  const [classSearch, setClassSearch] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloadingLedger, setDownloadingLedger] = useState(false);

  useEffect(() => {
    if (!session && academic.data?.data.session) setSession(academic.data.data.session);
    if (!term && academic.data?.data.term) setTerm(academic.data.data.term);
  }, [academic.data?.data.session, academic.data?.data.term, session, term]);

  const classes = useQuery({
    queryKey: ['finance-classes'],
    queryFn: async () => (await apiGet<Array<{ id: string; name: string }>>('/classes', { limit: 200 })).data,
    staleTime: 5 * 60_000,
  });

  const summary = useQuery({
    queryKey: ['finance-summary', session, term, classId],
    queryFn: async () => (await apiGet<Summary>('/finance/summary', { session, term, classId: classId || undefined })).data,
    enabled: canApprove && Boolean(session && term),
  });

  const paymentRequests = useQuery({
    queryKey: ['finance-payment-requests'],
    queryFn: async () =>
      (await apiGet<{ pending: PaymentRequest[]; rejected: PaymentRequest[] }>('/finance/payments/pending')).data,
    enabled: canApprove,
  });

  const mySubmissions = useQuery({
    queryKey: ['finance-my-submissions'],
    queryFn: async () => (await apiGet<PaymentRequest[]>('/finance/payments/my-submissions')).data,
    enabled: !canApprove,
  });

  const ledger = useQuery({
    queryKey: ['finance-ledger', session, term, classId, query, page, focusPaymentId],
    queryFn: async () =>
      (await apiGet<LedgerResponse>('/finance/ledger', {
        session,
        term,
        classId: classId || undefined,
        search: query || undefined,
        focusPaymentId: focusPaymentId || undefined,
        page,
        limit: 20,
      })).data,
    enabled: Boolean(session && term),
  });

  useEffect(() => {
    if (!focusPaymentId || !paymentRequests.data) return;
    const pending = (paymentRequests.data.pending ?? []).find((request) => request.id === focusPaymentId);
    if (!pending) return;
    const timer = window.setTimeout(() => {
      document
        .querySelector<HTMLElement>(`[data-pending-payment-id="${focusPaymentId}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focusPaymentId, paymentRequests.data]);

  useEffect(() => {
    if (!focusPaymentId || !ledger.data) return;
    const row = ledger.data.rows.find((item) =>
      item.payments.some((payment) => payment.id === focusPaymentId),
    );
    if (!row) return;
    setExpanded(row.id);
    const timer = window.setTimeout(() => {
      document
        .querySelector<HTMLElement>(`[data-payment-id="${focusPaymentId}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [focusPaymentId, ledger.data]);

  const clearFocus = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('focus');
        return next;
      },
      { replace: true },
    );
  };

  const students = useQuery({
    queryKey: ['finance-student-options', studentClassId],
    queryFn: async () =>
      (await apiGet<StudentOption[]>('/students', {
        limit: 100,
        ...(studentClassId ? { classId: studentClassId } : {}),
      })).data,
    enabled: modalOpen,
    staleTime: 5 * 60_000,
  });

  const filteredClasses = useMemo(() => {
    const needle = classSearch.trim().toLowerCase();
    return (classes.data ?? []).filter((cls) => !needle || cls.name.toLowerCase().includes(needle));
  }, [classes.data, classSearch]);

  const selectableStudents = useMemo(() => {
    const list = students.data ?? [];
    if (!studentClassId) return list;
    const selectedClass = (classes.data ?? []).find((cls) => cls.id === studentClassId);
    return list.filter(
      (student) =>
        student.classId === studentClassId ||
        (selectedClass ? student.student?.className === selectedClass.name : false),
    );
  }, [students.data, studentClassId, classes.data]);

  const refreshLedgerViews = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['finance-ledger'] }),
      qc.invalidateQueries({ queryKey: ['finance-summary'] }),
      qc.invalidateQueries({ queryKey: ['finance-report'] }),
      qc.invalidateQueries({ queryKey: ['admin-overview'] }),
      qc.invalidateQueries({ queryKey: ['finance-payment-requests'] }),
      qc.invalidateQueries({ queryKey: ['finance-my-submissions'] }),
    ]);

  const downloadLedgerPdf = async () => {
    if (!session || !term) return;
    setDownloadingLedger(true);
    setNotice(null);
    try {
      const params = new URLSearchParams({ session, term, format: 'pdf' });
      if (classId) params.set('classId', classId);
      if (query) params.set('search', query);
      const response = await fetch(`${API_BASE}/finance/reports/ledger/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.message ?? 'Could not download the student ledger');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `student-ledger-${session.replace(/\//g, '-')}-${term.replace(/\s+/g, '-')}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not download the student ledger');
    } finally {
      setDownloadingLedger(false);
    }
  };

  const reversals = useQuery({
    queryKey: ['finance-reversals', 'PENDING'],
    queryFn: async () => (await apiGet<ReversalRequest[]>('/finance/reversals', { status: 'PENDING' })).data,
    enabled: canApprove,
  });

  const resetFilters = () => {
    setSession(academic.data?.data.session ?? '');
    setTerm(academic.data?.data.term ?? '');
    setClassId('');
    setSearch('');
    setQuery('');
    setPage(1);
  };

  const openPayment = () => {
    setEditingPayment(null);
    setStudentClassId(classId || '');
    setClassSearch('');
    setForm({
      ...emptyForm,
      session: session || academic.data?.data.session || '',
      term: term || academic.data?.data.term || '',
      paidAt: new Date().toISOString().slice(0, 10),
    });
    setNotice(null);
    setModalOpen(true);
  };

  const openEdit = (payment: Payment, row: LedgerRow) => {
    const matchingClass = (classes.data ?? []).find((cls) => cls.name === row.className);
    setEditingPayment(payment);
    setStudentClassId(row.classId ?? matchingClass?.id ?? '');
    setClassSearch('');
    setForm({
      studentId: row.studentId,
      session: payment.session,
      term: payment.term,
      category: payment.category,
      method: payment.method,
      amountNaira: String(payment.amountKobo / 100),
      paidAt: new Date(payment.paidAt).toISOString().slice(0, 10),
      description: payment.description ?? '',
    });
    setNotice(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingPayment(null);
    setStudentClassId('');
    setClassSearch('');
  };

  const savePayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.studentId || !form.amountNaira) {
      setNotice('Select a student and enter an amount.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const payload = {
        session: form.session,
        term: form.term,
        category: form.category,
        method: form.method,
        amountNaira: Number(form.amountNaira),
        paidAt: form.paidAt,
        description: form.description,
      };
      if (editingPayment) {
        const response = await apiPatch<{ payment: Payment }>(`/finance/payments/${editingPayment.id}`, payload);
        closeModal();
        setNotice(`Payment ${response.data.payment.receiptNo} updated.`);
        await refreshLedgerViews();
      } else {
        const response = await apiPost<{ payment: Payment; student: any }>('/finance/payments', {
          studentId: form.studentId,
          ...payload,
        });
        closeModal();
        if (response.data.payment.status === 'PENDING') {
          setNotice(`Payment submitted for admin approval. Ref ${response.data.payment.receiptNo} — it will be recorded once approved.`);
          await refreshLedgerViews();
        } else {
          setNotice(`Payment recorded. Receipt ${response.data.payment.receiptNo}.`);
          await refreshLedgerViews();
          printPaymentReceipt(response.data.payment, response.data.student);
        }
      }
    } catch (error: any) {
      setNotice(error?.message ?? (editingPayment ? 'Could not update the payment' : 'Could not record the payment'));
    } finally {
      setBusy(false);
    }
  };

  const deletePayment = async (payment: Payment) => {
    const message =
      payment.status === 'REVERSED'
        ? `Delete payment ${payment.receiptNo} and its reversal history? The original receipt and any linked reversal transaction will be removed permanently.`
        : `Delete payment ${payment.receiptNo} for ${money(payment.amountKobo)}? This removes it from the ledger and cannot be undone.`;
    if (!window.confirm(message)) return;
    try {
      await apiDelete(`/finance/payments/${payment.id}`);
      setNotice(
        payment.status === 'REVERSED'
          ? `Payment ${payment.receiptNo} and its reversal records were deleted.`
          : `Payment ${payment.receiptNo} deleted.`,
      );
      await refreshLedgerViews();
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not delete the payment');
    }
  };

  const requestReversal = async (payment: Payment) => {
    const reason = window.prompt(`Why should ${payment.receiptNo} be reversed?`);
    if (!reason) return;
    try {
      await apiPost(`/finance/payments/${payment.id}/reversal-request`, { reason });
      setNotice(`Reversal request for ${payment.receiptNo} sent to an administrator.`);
      await qc.invalidateQueries({ queryKey: ['finance-reversals'] });
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not request a reversal');
    }
  };

  const decideReversal = async (request: ReversalRequest, decision: 'approve' | 'reject') => {
    const reason = decision === 'reject' ? window.prompt('Reason for rejecting this reversal') ?? '' : undefined;
    try {
      await apiPost(`/finance/reversals/${request.id}/${decision}`, { reason });
      setNotice(`Reversal ${decision === 'approve' ? 'approved' : 'rejected'}.`);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['finance-reversals'] }),
        refreshLedgerViews(),
      ]);
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not update the reversal request');
    }
  };

  const decidePayment = async (payment: PaymentRequest, decision: 'approve' | 'reject') => {
    const label = `${payment.student?.user_name ?? 'student'} · ${money(payment.amountKobo)}`;
    let reason: string | undefined;
    if (decision === 'reject') {
      const entered = window.prompt(`Reason for rejecting the payment from ${label}`);
      if (entered === null) return;
      reason = entered.trim();
    } else if (!window.confirm(`Approve this payment of ${money(payment.amountKobo)} from ${payment.student?.user_name ?? 'this student'}? It will now count towards the ledger.`)) {
      return;
    }
    try {
      await apiPost(`/finance/payments/${payment.id}/${decision}`, { reason });
      setNotice(
        decision === 'approve'
          ? `Payment approved and recorded (${payment.receiptNo}).`
          : `Payment rejected (${payment.receiptNo}).`,
      );
      await refreshLedgerViews();
    } catch (error: any) {
      setNotice(error?.message ?? 'Could not update the payment request');
    }
  };

  const totalPages = Math.max(1, Math.ceil((ledger.data?.meta.total ?? 0) / 20));

  return (
    <div className="space-y-5">
      {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}

      {focusPaymentId && (
        <p className="flex flex-wrap items-center justify-between gap-2 rounded border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800">
          <span>Opened a payment from your notifications.</span>
          <button type="button" onClick={clearFocus} className="text-xs font-bold text-brand-700 underline">
            Show all students
          </button>
        </p>
      )}

      {canApprove && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Expected" value={money(summary.data?.chargedKobo ?? 0)} hint="Published term charges" />
          <StatTile label="Collected" value={money(summary.data?.collectedKobo ?? 0)} hint="Confirmed payments" />
          <StatTile label="Outstanding" value={money(summary.data?.outstandingKobo ?? 0)} hint="Students with balances" />
          <StatTile label="Students" value={String(summary.data?.students ?? 0)} hint={`${summary.data?.feeSchedules ?? 0} fee schedule(s)`} />
        </div>
      )}

      {canApprove && ((paymentRequests.data?.pending.length ?? 0) > 0 || (paymentRequests.data?.rejected.length ?? 0) > 0) && (
        <Card>
          <CardHead
            title="Payment approvals"
            sub="Bursar-recorded payments wait here before they count towards balances and reports."
          />
          <div className="divide-y divide-line">
            {(paymentRequests.data?.pending ?? []).map((request) => (
              <div
                key={request.id}
                data-pending-payment-id={request.id}
                className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                  focusPaymentId === request.id ? 'bg-amber-50 ring-2 ring-inset ring-amber-300' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {request.student?.user_name ?? 'Student'} · {money(request.amountKobo)}
                    <span className="ml-2 font-mono text-[11px] font-normal text-muted">{request.receiptNo}</span>
                    <Pill tone="amber">PENDING</Pill>
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {request.category.replaceAll('_', ' ')} · {request.method} · {new Date(request.paidAt).toLocaleDateString()}
                    {request.recordedByName ? ` · recorded by ${request.recordedByName}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => decidePayment(request, 'reject')} className="min-h-10 rounded border border-line px-4 text-xs font-bold text-rose-700 hover:border-rose-300">
                    Reject
                  </button>
                  <button type="button" onClick={() => decidePayment(request, 'approve')} className="min-h-10 rounded bg-brand-500 px-4 text-xs font-bold text-white hover:bg-brand-700">
                    Approve payment
                  </button>
                </div>
              </div>
            ))}
            {(paymentRequests.data?.rejected ?? []).slice(0, 5).map((request) => (
              <div key={request.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted">
                  <span className="font-bold text-ink">{request.student?.user_name ?? 'Student'}</span> · {money(request.amountKobo)} · {request.receiptNo}
                  {request.rejectionReason ? ` — ${request.rejectionReason}` : ''}
                </p>
                <Pill tone="rose">REJECTED</Pill>
              </div>
            ))}
          </div>
        </Card>
      )}

      {!canApprove && (mySubmissions.data?.length ?? 0) > 0 && (
        <Card>
          <CardHead title="My submitted payments" sub="These count only after an administrator approves them." />
          <ul className="divide-y divide-line">
            {(mySubmissions.data ?? []).map((request) => (
              <li key={request.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {request.student?.user_name ?? 'Student'} · {money(request.amountKobo)}
                    <span className="ml-2 font-mono text-[11px] font-normal text-muted">{request.receiptNo}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {request.category.replaceAll('_', ' ')} · {request.method} · {new Date(request.paidAt).toLocaleDateString()}
                    {request.status === 'REJECTED' && request.rejectionReason ? ` — ${request.rejectionReason}` : ''}
                  </p>
                </div>
                <Pill tone={request.status === 'REJECTED' ? 'rose' : 'amber'}>{request.status}</Pill>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {canApprove && (reversals.data?.length ?? 0) > 0 && (
        <Card>
          <CardHead title="Pending reversal requests" sub="Approving creates a linked negative transaction; the original receipt stays on record." />
          <ul className="divide-y divide-line">
            {(reversals.data ?? []).map((request) => (
              <li key={request.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {request.payment?.student?.user_name ?? 'Student'} · {money(request.payment?.amountKobo ?? 0)}
                    <span className="ml-2 font-mono text-[11px] font-normal text-muted">{request.payment?.receiptNo ?? ''}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{request.reason} · {new Date(request.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => decideReversal(request, 'reject')} className="min-h-10 rounded border border-line px-4 text-xs font-bold text-rose-700 hover:border-rose-300">
                    Reject
                  </button>
                  <button type="button" onClick={() => decideReversal(request, 'approve')} className="min-h-10 rounded bg-brand-500 px-4 text-xs font-bold text-white hover:bg-brand-700">
                    Approve reversal
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h3 className="font-display text-base font-extrabold text-ink">Student ledgers</h3>
            <p className="mt-0.5 text-xs text-muted">{ledger.data?.meta.total ?? 0} student(s) · {session || '—'} · {term || '—'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canApprove && (
              <Link
                to={ROUTES.adminFinanceSettings}
                className="inline-flex min-h-10 items-center rounded border border-line bg-white px-4 text-sm font-bold text-brand-800 hover:border-brand-500"
              >
                <Plus size={15} className="mr-2" /> Add fee
              </Link>
            )}
            {canApprove && (
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('lwu:ai-draft', {
                      detail: {
                        prompt:
                          'Create a fee notice draft for students with outstanding fees in the current term. Ask me for the title, message, class or students if needed, and save it as a draft for review.',
                      },
                    }),
                  )
                }
                className="inline-flex min-h-10 items-center rounded border border-brand-500 bg-brand-900 px-4 text-sm font-bold text-lime-accent hover:bg-brand-700"
              >
                <Sparkles size={15} className="mr-2" /> Ask School Agent
              </button>
            )}
            {canApprove && (
              <Link
                to={ROUTES.adminFeeNotices}
                className="inline-flex min-h-10 items-center rounded border border-brand-500 bg-brand-50 px-4 text-sm font-bold text-brand-800 hover:bg-brand-100"
              >
                <BellRing size={15} className="mr-2" /> Send fee notice
              </Link>
            )}
            <button type="button" onClick={downloadLedgerPdf} disabled={downloadingLedger || !session || !term} className="inline-flex min-h-10 items-center rounded border border-line bg-white px-4 text-sm font-bold hover:border-brand-500 hover:text-brand-700 disabled:opacity-60">
              <Download size={15} className="mr-2" /> {downloadingLedger ? 'Preparing…' : 'Ledger PDF'}
            </button>
            <button type="button" onClick={openPayment} className="inline-flex min-h-10 items-center rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700">
              <Plus size={15} className="mr-2" /> Record payment
            </button>
          </div>
        </div>
        <form
          className="flex flex-wrap gap-2 border-b border-line px-5 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search);
            setPage(1);
          }}
        >
          <select value={session} onChange={(event) => { setSession(event.target.value); setPage(1); }} aria-label="Session" className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold">
            {(academic.data?.data.sessionOptions ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select value={term} onChange={(event) => { setTerm(event.target.value); setPage(1); }} aria-label="Term" className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold">
            {['First Term', 'Second Term', 'Third Term'].map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select value={classId} onChange={(event) => { setClassId(event.target.value); setPage(1); }} aria-label="Class" className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold">
            <option value="">All classes</option>
            {(classes.data ?? []).map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
          </select>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, admission no or email…" className="min-h-11 w-full max-w-xs rounded border border-line px-3 text-sm outline-none focus:border-brand-500" />
          <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">Search</button>
          {(search || classId) && <button type="button" onClick={resetFilters} className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">Reset</button>}
        </form>

        {ledger.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={5} /></div>
        ) : ledger.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load the student ledger" onRetry={() => ledger.refetch()} /></div>
        ) : !ledger.data?.rows.length ? (
          <div className="px-5 py-5"><EmptyState message="No students match this period and filter." /></div>
        ) : (
          <>
            <TableWrap>
              <table className="w-full min-w-[1120px] text-left text-sm">
                <thead>
                  <tr>
                    <Th>S/N</Th>
                    <Th>Admission Number</Th>
                    <Th>Student</Th>
                    <Th>Class</Th>
                    <Th>Fee items</Th>
                    <Th>Total Paid</Th>
                    <Th>Outstanding</Th>
                    <Th>Remarks</Th>
                    <Th><span className="sr-only">Open</span></Th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.data.rows.map((row, index) => {
                    const isOpen = expanded === row.id;
                    const rowHasFocus = Boolean(
                      focusPaymentId && row.payments.some((payment) => payment.id === focusPaymentId),
                    );
                    return (
                      <Fragment key={row.id}>
                        <tr
                          data-ledger-row={row.id}
                          className={`cursor-pointer hover:bg-brand-50/40 ${
                            rowHasFocus ? 'bg-brand-50 ring-2 ring-inset ring-brand-300' : ''
                          }`}
                          onClick={() => setExpanded(isOpen ? null : row.id)}
                        >
                          <Td>{(ledger.data!.meta.page - 1) * 20 + index + 1}.</Td>
                          <Td className="font-bold">{row.admissionNumber || '—'}</Td>
                          <Td>{row.name}<span className="block text-xs text-muted">{row.payments.length} payment(s)</span></Td>
                          <Td>{row.className || '—'}</Td>
                          <Td>
                            {row.charges?.length ? (
                              <div className="flex max-w-[280px] flex-wrap gap-1.5">
                                {row.charges.map((charge) => (
                                  <span
                                    key={charge.id}
                                    title={charge.description || charge.category.replaceAll('_', ' ')}
                                    className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-800"
                                  >
                                    {charge.category.replaceAll('_', ' ')}
                                    <span className="font-extrabold">{money(charge.amountKobo)}</span>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-muted">No charges</span>
                            )}
                          </Td>
                          <Td className="font-bold text-brand-700">{money(row.paidKobo)}</Td>
                          <Td className={row.outstandingKobo > 0 ? 'font-bold text-rose-700' : 'font-bold text-brand-700'}>{money(row.outstandingKobo)}</Td>
                          <Td>{row.outstandingKobo > 0 ? 'Balance outstanding' : 'No outstanding balance'}</Td>
                          <Td>{isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</Td>
                        </tr>
                        {isOpen && (
                          <tr key={`${row.id}-details`}>
                            <td colSpan={9} className="bg-cream px-5 py-4">
                              <div className="overflow-x-auto rounded border border-line bg-white">
                                <table className="w-full min-w-[860px] text-left text-xs">
                                  <thead>
                                    <tr className="bg-brand-50/60">
                                      <Th>Category</Th>
                                      <Th>Amount</Th>
                                      <Th>Method</Th>
                                      <Th>Transaction Ref.</Th>
                                      <Th>Date</Th>
                                      <Th>Description</Th>
                                      <Th>Status</Th>
                                      <Th>Action</Th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {row.payments.length === 0 ? (
                                      <tr><td colSpan={8} className="border-b border-line px-5 py-3.5 text-muted">No payments recorded for this student in this term.</td></tr>
                                    ) : row.payments.map((payment) => (
                                      <tr
                                        key={payment.id}
                                        data-payment-id={payment.id}
                                        className={focusPaymentId === payment.id ? 'bg-brand-50' : ''}
                                      >
                                        <Td>{payment.category.replaceAll('_', ' ')}</Td>
                                        <Td className={payment.amountKobo < 0 ? 'font-bold text-rose-700' : 'font-bold'}>{money(payment.amountKobo)}</Td>
                                        <Td>{payment.method}</Td>
                                        <Td className="font-mono text-[11px]">{payment.transactionId}</Td>
                                        <Td>{new Date(payment.paidAt).toLocaleDateString()}</Td>
                                        <Td>{payment.description || '—'}</Td>
                                        <Td>
                                          <Pill tone={payment.status === 'CONFIRMED' ? 'emerald' : payment.status === 'PENDING' ? 'amber' : 'rose'}>
                                            {payment.status}
                                          </Pill>
                                        </Td>
                                        <Td>
                                          <div className="flex flex-wrap gap-2">
                                            {(payment.status === 'CONFIRMED' || payment.status === 'REVERSED') && (
                                              <button type="button" onClick={() => printPaymentReceipt(payment, { user_name: row.name, student: { studentCode: row.admissionNumber, className: row.className } })} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline">
                                                <Printer size={12} /> Receipt
                                              </button>
                                            )}
                                            {payment.status === 'CONFIRMED' && payment.amountKobo > 0 && (
                                              <button type="button" onClick={() => requestReversal(payment)} className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 hover:underline">
                                                <RotateCcw size={12} /> Reverse
                                              </button>
                                            )}
                                            {canApprove && (payment.status === 'PENDING' || payment.status === 'CONFIRMED') && payment.amountKobo > 0 && (
                                              <button type="button" onClick={() => openEdit(payment, row)} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline">
                                                <Pencil size={12} /> Edit
                                              </button>
                                            )}
                                            {canApprove && payment.amountKobo > 0 && (
                                              <button type="button" onClick={() => deletePayment(payment)} className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 hover:underline">
                                                <Trash2 size={12} /> Delete
                                              </button>
                                            )}
                                          </div>
                                        </Td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </TableWrap>
            <Pagination
              total={ledger.data.meta.total}
              page={ledger.data.meta.page}
              pageCount={totalPages}
              limit={20}
              onPage={setPage}
              onLimit={() => {}}
              disabled={ledger.isFetching}
              noun="student(s)"
            />
          </>
        )}
      </Card>

      <Card className="p-5">
        <CardHead title="Payment workflow" sub="Recorded payments are audited; only approved payments count in the ledger." />
        <div className="mt-3 grid gap-3 text-sm text-muted sm:grid-cols-3">
          <p><ReceiptText size={15} className="mr-1 inline text-brand-700" /> Unique receipt and transaction IDs.</p>
          <p>Cash and manual entries are attributed to the signed-in bursar.</p>
          <p>Bursar-recorded payments wait for admin approval before they count in balances and reports.</p>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={closeModal} title={editingPayment ? 'Edit payment' : 'Record payment'}>
        <form onSubmit={savePayment} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Search class
              <input
                value={classSearch}
                onChange={(event) => setClassSearch(event.target.value)}
                placeholder="Type to filter classes…"
                className={input}
                disabled={Boolean(editingPayment)}
              />
            </label>
            <label className="block text-sm font-semibold">Class
              <select
                value={studentClassId}
                onChange={(event) => {
                  setStudentClassId(event.target.value);
                  if (!editingPayment) setForm((current) => ({ ...current, studentId: '' }));
                }}
                className={input}
                disabled={Boolean(editingPayment)}
              >
                <option value="">All classes</option>
                {filteredClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Student
              <select value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} className={input} required disabled={Boolean(editingPayment)}>
                <option value="">{selectableStudents.length ? 'Select a student…' : 'No students in this class'}</option>
                {selectableStudents.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.user_name} · {student.student?.studentCode ?? student.user_email}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">Payment date
              <input type="date" value={form.paidAt} onChange={(event) => setForm({ ...form, paidAt: event.target.value })} className={input} required />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Session
              <select value={form.session} onChange={(event) => setForm({ ...form, session: event.target.value })} className={input}>
                {(academic.data?.data.sessionOptions ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Term
              <select value={form.term} onChange={(event) => setForm({ ...form, term: event.target.value })} className={input}>
                {['First Term', 'Second Term', 'Third Term'].map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Payment category
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className={input}>
                <option value="SCHOOL_FEE">School Fee</option>
                <option value="NEW_ENTRY">New Entry</option>
                <option value="APPLICATION_FEE">Application Fee</option>
                <option value="EXAMINATION_FEE">Examination Fee</option>
                <option value="OTHERS">Others</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">Payment method
              <select value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })} className={input}>
                <option value="CASH">Cash</option>
                <option value="TRANSFER">Transfer</option>
                <option value="POS">POS</option>
                <option value="ONLINE">Online</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-semibold">Amount (₦)
            <input type="number" min={1} step="0.01" value={form.amountNaira} onChange={(event) => setForm({ ...form, amountNaira: event.target.value })} className={input} required />
          </label>
          <label className="block text-sm font-semibold">Description
            <input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="e.g. Part payment for second term" className={input} />
          </label>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={closeModal} className="min-h-11 flex-1 rounded border border-line text-sm font-bold text-muted hover:text-ink">Cancel</button>
            <button type="submit" disabled={busy} className="min-h-11 flex-1 rounded bg-brand-500 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              {busy ? 'Saving…' : editingPayment ? 'Save changes' : 'Record & print receipt'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
