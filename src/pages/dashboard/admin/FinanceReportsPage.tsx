import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Card, CardHead, ErrorState, LoadingSkeleton, PageHeader, TableWrap, Td, Th } from '@/components/dashboard/DashboardUI';
import { API_BASE, apiGet, tokenStore } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';

type Report = {
  key: string;
  title: string;
  subtitle: string;
  columns: Array<{ key: string; label: string }>;
  rows: Array<Record<string, any>>;
  totals?: Record<string, any>;
};

const REPORTS = [
  { key: 'daily', label: 'Daily collection' },
  { key: 'weekly', label: 'Weekly income' },
  { key: 'termly', label: 'Termly school fees' },
  { key: 'outstanding', label: 'Outstanding fees' },
  { key: 'student', label: 'Student payment history' },
  { key: 'classes', label: 'Class payment analysis' },
  { key: 'expenditures', label: 'School expenditure' },
  { key: 'income-vs-expenditure', label: 'Income vs expenditure' },
  { key: 'annual', label: 'Annual financial statement' },
];

const input = 'mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

export const FinanceReportsPage = () => {
  const academic = useAcademicSettings();
  const [key, setKey] = useState('daily');
  const [session, setSession] = useState('');
  const [term, setTerm] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [from, setFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [studentId, setStudentId] = useState('');

  useEffect(() => {
    if (!session && academic.data?.data.session) setSession(academic.data.data.session);
    if (!term && academic.data?.data.term) setTerm(academic.data.data.term);
  }, [academic.data?.data.session, academic.data?.data.term, session, term]);

  const students = useQuery({
    queryKey: ['finance-report-students'],
    queryFn: async () => (await apiGet<Array<{ id: string; user_name: string; student?: { studentCode?: string } | null }>>('/students', { limit: 500 })).data,
    staleTime: 5 * 60_000,
  });

  const params = {
    session,
    term,
    ...(key === 'daily' ? { date } : {}),
    ...(['weekly', 'income-vs-expenditure', 'expenditures'].includes(key) ? { from, to } : {}),
    ...(key === 'student' ? { studentId } : {}),
  };

  const report = useQuery({
    queryKey: ['finance-report', key, params],
    queryFn: async () => (await apiGet<Report>(`/finance/reports/${key}`, params as any)).data,
    enabled: Boolean(session && term && (key !== 'student' || studentId)),
  });

  const download = async (format: 'xlsx' | 'pdf') => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([name, value]) => { if (value) search.set(name, String(value)); });
    search.set('format', format);
    const response = await fetch(`${API_BASE}/finance/reports/${key}/export?${search.toString()}`, {
      headers: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      window.alert(payload?.message ?? 'Export failed');
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${key}-report.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Finance"
        title="Financial Reports"
        text="Daily, weekly, termly and annual reports. Export any report to Excel or PDF."
        actions={
          <div className="flex gap-2">
            <button type="button" onClick={() => download('xlsx')} className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 text-sm font-bold hover:border-brand-500">
              <FileSpreadsheet size={15} className="mr-2" /> Excel
            </button>
            <button type="button" onClick={() => download('pdf')} className="inline-flex min-h-11 items-center rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">
              <FileText size={15} className="mr-2" /> PDF
            </button>
          </div>
        }
      />

      <Card className="p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="block text-sm font-semibold">Report
            <select value={key} onChange={(event) => setKey(event.target.value)} className={input}>
              {REPORTS.map((report) => <option key={report.key} value={report.key}>{report.label}</option>)}
            </select>
          </label>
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
          {key === 'daily' && (
            <label className="block text-sm font-semibold">Date
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={input} />
            </label>
          )}
          {['weekly', 'income-vs-expenditure', 'expenditures'].includes(key) && (
            <>
              <label className="block text-sm font-semibold">From
                <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className={input} />
              </label>
              <label className="block text-sm font-semibold">To
                <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className={input} />
              </label>
            </>
          )}
          {key === 'student' && (
            <label className="block text-sm font-semibold sm:col-span-2">Student
              <select value={studentId} onChange={(event) => setStudentId(event.target.value)} className={input}>
                <option value="">Select a student…</option>
                {(students.data ?? []).map((student) => (
                  <option key={student.id} value={student.id}>{student.student?.studentCode ?? ''} · {student.user_name}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </Card>

      <Card>
        <CardHead title={report.data?.title ?? 'Report'} sub={report.data?.subtitle ?? 'Choose filters to load a report'} />
        {report.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={5} /></div>
        ) : report.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load this report" onRetry={() => report.refetch()} /></div>
        ) : report.data ? (
          <>
            <TableWrap>
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead><tr>{report.data.columns.map((column) => <Th key={column.key}>{column.label}</Th>)}</tr></thead>
                <tbody>
                  {report.data.rows.length === 0 ? (
                    <tr><Td className="text-muted">No rows for this report and filter.</Td></tr>
                  ) : report.data.rows.map((row, index) => (
                    <tr key={index}>
                      {report.data!.columns.map((column) => (
                        <Td key={column.key} className={column.key === 'amount' || column.key === 'net' ? 'font-bold' : ''}>
                          {typeof row[column.key] === 'number' ? row[column.key].toLocaleString('en-NG') : row[column.key] ?? '—'}
                        </Td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            {report.data.totals && (
              <div className="flex flex-wrap gap-4 border-t border-line px-5 py-4 text-sm font-bold">
                <Download size={15} className="text-brand-700" />
                {Object.entries(report.data.totals).map(([name, value]) => <span key={name}>{name.replaceAll('_', ' ')}: {typeof value === 'number' ? value.toLocaleString('en-NG') : String(value)}</span>)}
              </div>
            )}
          </>
        ) : null}
      </Card>
    </div>
  );
};
