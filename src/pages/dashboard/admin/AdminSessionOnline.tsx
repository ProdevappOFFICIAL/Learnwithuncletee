import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card, CardHead, EmptyState, ErrorState, LoadingSkeleton,
  PageHeader, Pagination, Pill, TableWrap, Td, Th,
} from '@/components/dashboard/DashboardUI';
import { apiDelete, apiGet } from '@/lib/api';
import { usePagedList } from '@/lib/pagedQuery';
import { useResource } from '@/context/AuthContext';
import { useAcademicSettings, ACADEMIC_TERMS } from '@/lib/academic';
import { sessionOptions } from '@/data/dashboard';
import type { ClassItem } from '@/data/dashboard';
import { Camera, Clock, CheckCircle2, XCircle, Eye, X } from 'lucide-react';

interface SessionRow {
  id: string;
  userId: string;
  examId: string;
  submitted: boolean;
  marked: boolean;
  timeLeft?: number | null;
  overallScore?: number | null;
  startedAt?: string | null;
  lastActive?: string | null;
  lastAction?: string | null;
  currentQuestion?: number | null;
  user?: { id: string; user_name: string; user_email: string; class?: { name: string } | null };
  exam?: { id: string; exam_name: string; minutes: number };
  deployment?: { id: string; code: string } | null;
  session?: string | null;
  term?: string | null;
  attemptNo?: number;
  clientEnvironment?: 'WEB' | 'DESKTOP';
  proctorPhotoStatus?: string;
  proctorPhotoUrl?: string | null;
  proctorPhotoCapturedAt?: string | null;
  createdAt: string;
}

const fmtTime = (secs?: number | null) => {
  if (secs == null) return '—';
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}m ${s}s`;
};

const actionLabel = (action?: string | null) => {
  if (!action) return '—';
  return action
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

export const AdminSessionOnline = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const classes = useResource<ClassItem[]>('/classes', { limit: 200 });
  const academic = useAcademicSettings();
  const [session, setSession] = useState('');
  const [term, setTerm] = useState('');
  const [photoView, setPhotoView] = useState<{
    url: string;
    pupil: string;
    exam: string;
    capturedAt?: string | null;
  } | null>(null);
  const sessionChoices = academic.data?.data.sessionOptions ?? sessionOptions();
  useEffect(() => {
    if (!session && academic.data?.data.session) setSession(academic.data.data.session);
    if (!term && academic.data?.data.term) setTerm(academic.data.data.term);
  }, [session, term, academic.data]);

  useEffect(() => {
    if (!photoView) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPhotoView(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photoView]);

  const sessions = usePagedList<SessionRow>(
    ['online-sessions', query, classFilter, session, term],
    (page, limit) =>
      apiGet<SessionRow[]>('/exam-sessions/online', {
        searchTerm: query || undefined,
        classId: classFilter || undefined,
        session: session || undefined,
        term: term || undefined,
        page,
        limit,
      }),
  );

  const remove = async (row: SessionRow) => {
    if (!confirm(`Delete session for ${row.user?.user_name ?? 'this pupil'} on "${row.exam?.exam_name ?? 'this exam'}"? This cannot be undone.`)) return;
    try {
      await apiDelete(`/exam-sessions/online/${row.id}`);
      setNotice('Session deleted.');
      sessions.invalidate();
    } catch (err: any) {
      setNotice(err?.message ?? 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Exam & Test — Sessions"
        title="Online Sessions"
        text="Captures every student's exam sitting — including those who started but never submitted. Click a session to view their full question-by-question responses."
      />
      {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}

      <Card>
        <CardHead title="All online sessions" sub={`${sessions.total} total`} />
        <form
          className="flex flex-wrap gap-2 border-b border-line px-5 py-4"
          onSubmit={(e) => { e.preventDefault(); setQuery(search); sessions.resetPage(); }}
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pupil or exam…"
            aria-label="Search sessions"
            className="min-h-11 w-full max-w-xs rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
          />
          <select
            value={classFilter}
            onChange={(e) => { setClassFilter(e.target.value); sessions.resetPage(); }}
            aria-label="Filter by class"
            className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
          >
            <option value="">All classes</option>
            {(classes.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={session} onChange={(e) => { setSession(e.target.value); sessions.resetPage(); }} aria-label="Filter by session" className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold">
            {sessionChoices.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <select value={term} onChange={(e) => { setTerm(e.target.value); sessions.resetPage(); }} aria-label="Filter by term" className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold">
            {ACADEMIC_TERMS.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">Search</button>
          {(search || classFilter || session || term) && (
            <button type="button" onClick={() => { setSearch(''); setQuery(''); setClassFilter(''); setSession(academic.data?.data.session ?? ''); setTerm(academic.data?.data.term ?? ''); sessions.resetPage(); }} className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">Reset</button>
          )}
        </form>

        {sessions.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={5} /></div>
        ) : sessions.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load sessions" onRetry={() => sessions.refetch()} /></div>
        ) : sessions.rows.length === 0 ? (
          <div className="px-5 py-5"><EmptyState message="No online sessions recorded yet." /></div>
        ) : (
          <>
            <TableWrap>
              <table className={`w-full min-w-[1050px] text-left text-sm transition-opacity ${sessions.isFetching ? 'opacity-60' : ''}`}>
                <thead>
                  <tr>
                    <Th>Pupil</Th>
                    <Th>Mode</Th>
                    <Th>Photo</Th>
                    <Th>Exam</Th>
                    <Th>Session / Term</Th>
                    <Th>Class</Th>
                    <Th>Time Left</Th>
                    <Th>Score</Th>
                    <Th>Submitted</Th>
                    <Th>Marked</Th>
                    <Th>Last Active</Th>
                    <Th>Activity</Th>
                    <Th><span className="sr-only">Actions</span></Th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.rows.map((r) => (
                    <tr key={r.id} className="hover:bg-cream/40 transition-colors">
                      <Td>
                        <span className="font-bold">{r.user?.user_name ?? '—'}</span>
                        <span className="block text-xs text-muted">{r.user?.user_email ?? ''}</span>
                      </Td>
                      <Td>
                        <Pill tone={r.clientEnvironment === 'DESKTOP' ? 'violet' : 'sky'}>
                          {r.clientEnvironment === 'DESKTOP' ? 'Desktop' : 'Web'}
                        </Pill>
                      </Td>
                      <Td>
                        {r.proctorPhotoUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPhotoView({
                                url: r.proctorPhotoUrl as string,
                                pupil: r.user?.user_name ?? 'Pupil',
                                exam: r.exam?.exam_name ?? 'Exam',
                                capturedAt: r.proctorPhotoCapturedAt ?? null,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-xs font-bold text-brand-700 hover:border-brand-500"
                          >
                            <Camera size={12} /> View
                          </button>
                        ) : (
                          <span className="text-xs text-muted">
                            {r.proctorPhotoStatus === 'PENDING' ? 'Pending' : '—'}
                          </span>
                        )}
                      </Td>
                      <Td>{r.exam?.exam_name ?? '—'}{r.attemptNo && r.attemptNo > 1 ? <span className="block text-xs text-muted">Attempt {r.attemptNo}</span> : null}</Td>
                      <Td className="text-muted text-xs">{r.session || '—'}{r.term ? ` · ${r.term}` : ''}</Td>
                      <Td className="text-muted">{r.user?.class?.name ?? '—'}</Td>
                      <Td>
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <Clock size={11} /> {fmtTime(r.timeLeft)}
                        </span>
                      </Td>
                      <Td>
                        {r.overallScore != null
                          ? <Pill tone={r.overallScore >= 75 ? 'emerald' : r.overallScore < 40 ? 'rose' : 'sky'}>{Math.round(r.overallScore)}%</Pill>
                          : <span className="text-xs text-muted">—</span>}
                      </Td>
                      <Td>
                        {r.submitted
                          ? <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-medium"><CheckCircle2 size={13} /> Yes</span>
                          : <span className="inline-flex items-center gap-1 text-rose-600 text-xs font-medium"><XCircle size={13} /> No</span>}
                      </Td>
                      <Td>
                        {r.marked
                          ? <Pill tone="emerald">Marked</Pill>
                          : <Pill tone="amber">Unmarked</Pill>}
                      </Td>
                      <Td className="text-muted text-xs">{r.lastActive ? new Date(r.lastActive).toLocaleString() : '—'}</Td>
                      <Td className="text-xs">
                        {r.lastAction ? (
                          <span className="inline-flex flex-col">
                            <span className="font-bold text-brand-700">{actionLabel(r.lastAction)}</span>
                            {r.currentQuestion != null && (
                              <span className="text-muted">Question {r.currentQuestion + 1}</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </Td>
                      <Td>
                        <span className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/dashboard/admin/exams/sessions/online/${r.id}`)}
                            className="inline-flex items-center gap-1 rounded border border-line px-2.5 py-1.5 text-xs font-bold hover:border-brand-500 hover:text-brand-700"
                            title="View full session detail"
                          >
                            <Eye size={13} /> View
                          </button>
                          <button type="button" onClick={() => remove(r)} className="rounded border border-line px-3 py-1.5 text-xs font-bold text-rose-700 hover:border-rose-300">Delete</button>
                        </span>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Pagination
              total={sessions.total}
              page={sessions.page}
              pageCount={sessions.pageCount}
              limit={sessions.limit}
              onPage={sessions.setPage}
              onLimit={sessions.setLimit}
              disabled={sessions.isFetching}
              noun="session(s)"
            />
          </>
        )}
      </Card>

      {photoView && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Proctoring photo for ${photoView.pupil}`}
        >
          <button
            type="button"
            aria-label="Close photo preview"
            onClick={() => setPhotoView(null)}
            className="absolute inset-0 bg-brand-900/80 backdrop-blur-sm"
          />
          <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-ink">{photoView.pupil}</p>
                <p className="truncate text-[11px] text-muted">
                  {photoView.exam}
                  {photoView.capturedAt
                    ? ` · captured ${new Date(photoView.capturedAt).toLocaleString()}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoView(null)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto bg-[#0b1f16] p-3 sm:p-5">
              <img
                src={photoView.url}
                alt={`Proctoring photo for ${photoView.pupil}`}
                className="mx-auto max-h-[74vh] max-w-full rounded object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
