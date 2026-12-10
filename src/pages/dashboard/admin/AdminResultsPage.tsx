import { useState } from 'react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, PageHeader, Pill, StatTile, TableWrap, Td, Th } from '@/components/dashboard/DashboardUI';
import { useResource } from '@/context/AuthContext';
import { apiPost } from '@/lib/api';
import { TERM_OPTIONS, sessionOptions, type GradeData } from '@/data/dashboard';
import type { ClassItem } from '@/data/dashboard';
import { Camera } from 'lucide-react';

interface ClassRow extends GradeData {
  studentName: string;
  studentCode: string;
}

interface ExamAttemptRow {
  id: string;
  overallScore: number;
  attempted_questions: number;
  total_questions: number;
  date: string;
  attemptNo?: number;
  user?: { user_name: string; user_email: string; class?: { name: string } | null };
  exam?: { exam_name: string };
  proctorPhotoUrl?: string | null;
  proctorPhotoCapturedAt?: string | null;
  onlineSessionId?: string | null;
}

//const SUBJECTS = ['Mathematics', 'English Language', 'Basic Science', 'Social Studies', 'ICT', 'Civic Education'];

export const AdminResultsPage = () => {
  const sessions = sessionOptions();
  const [subject, _setSubject] = useState('Mathematics');
  const [className, setClassName] = useState('');
  const [session, setSession] = useState('2025/2026');
  const [term, setTerm] = useState('First Term');
  const [examType, setExamType] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const selectClass = 'min-h-11 rounded border border-line bg-white px-3 text-sm font-bold';

  const classesRes = useResource<ClassItem[]>('/classes');
  const classOptions = Array.from(
    new Set([...(classesRes.data ?? []).map((c) => c.name)]),
  );
  const effectiveClass = classOptions.includes(className) ? className : (classOptions[0] ?? className);
  const results = useResource<ClassRow[]>('/school-results/class', { subject, className: effectiveClass, session, term });
  const classId = (classesRes.data ?? []).find((item) => item.name === effectiveClass)?.id;
  const onlineAttempts = useResource<ExamAttemptRow[]>('/results', {
    classId,
    session,
    term,
    examType: examType || undefined,
    limit: 50,
  });
  const offlineAttempts = useResource<ExamAttemptRow[]>('/offline-results', {
    classId,
    session,
    term,
    examType: examType || undefined,
    limit: 50,
  });
  const attempts: Array<ExamAttemptRow & { origin: 'ONLINE' | 'OFFLINE' }> = [
    ...(onlineAttempts.data ?? []).map((row) => ({ ...row, origin: 'ONLINE' as const })),
    ...(offlineAttempts.data ?? []).map((row) => ({ ...row, origin: 'OFFLINE' as const })),
  ].sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const attemptsLoading = onlineAttempts.loading || offlineAttempts.loading;
  const attemptsError = onlineAttempts.error || offlineAttempts.error;

  const data = results.data ?? [];
  const avg = data.length ? data.reduce((s, r) => s + r.total, 0) / data.length : 0;

  const publish = async (published: boolean) => {
    setNotice(null);
    try {
      await apiPost('/school-results/publish', { className: effectiveClass, session, term, published });
      setNotice(published ? `Published ${effectiveClass} · ${term}, ${session}. Pupils can now see it.` : `Hidden ${effectiveClass} · ${term}, ${session}.`);
      results.reload();
    } catch (err: any) {
      setNotice(err?.message ?? 'Failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Results oversight"
        text="Teacher-entered subject scores and exam attempts for the selected class, session and term."
        actions={
          <>
            <button type="button" onClick={() => publish(true)} className="inline-flex min-h-11 items-center rounded bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700">Publish selection</button>
            <button type="button" onClick={() => publish(false)} className="inline-flex min-h-11 items-center rounded border border-line bg-white px-5 py-2.5 text-sm font-bold hover:border-brand-500 hover:text-brand-700">Hide selection</button>
          </>
        }
      />
      {notice && <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">{notice}</p>}

      <Card className="p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Results selection</p>
        <p className="mt-1 text-sm text-muted">Choose the class, session and term. The broadsheet and exam attempts below follow this selection.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-semibold">Grade (class)
            <select value={effectiveClass} onChange={(e) => setClassName(e.target.value)} className={`${selectClass} mt-2 w-full`}>
              {classesRes.loading ? (
                <option>Loading classes…</option>
              ) : classOptions.length === 0 ? (
                <option value="">No classes found</option>
              ) : (
                classOptions.map((c) => <option key={c} value={c}>{c}</option>)
              )}
            </select>
          </label>
          <label className="block text-sm font-semibold">Session
            <select value={session} onChange={(e) => setSession(e.target.value)} className={`${selectClass} mt-2 w-full`}>
              {sessions.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Term
            <select value={term} onChange={(e) => setTerm(e.target.value)} className={`${selectClass} mt-2 w-full`}>
              {TERM_OPTIONS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
      </Card>

      <Card>
        <CardHead
          title="Exam attempts"
          sub={`${effectiveClass} · ${term}, ${session} · filter by exam name`}
        />
        <div className="flex flex-wrap items-end gap-3 border-b border-line px-5 py-4">
          <label className="block text-sm font-semibold">
            Exam type
            <select
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
              className={`${selectClass} mt-2 block min-w-[180px]`}
            >
              <option value="">All exams</option>
              <option value="cbt1">CBT 1</option>
              <option value="cbt2">CBT 2</option>
              <option value="exam">Examination</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              onlineAttempts.reload();
              offlineAttempts.reload();
            }}
            className="min-h-11 rounded border border-line bg-white px-4 text-sm font-bold hover:border-brand-500 hover:text-brand-700"
          >
            Refresh
          </button>
          {examType && (
            <button
              type="button"
              onClick={() => setExamType('')}
              className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
            >
              Clear filter
            </button>
          )}
        </div>
        {attemptsLoading ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={3} /></div>
        ) : attemptsError ? (
          <div className="px-5 py-5">
            <ErrorState
              message={attemptsError}
              onRetry={() => {
                onlineAttempts.reload();
                offlineAttempts.reload();
              }}
            />
          </div>
        ) : attempts.length === 0 ? (
          <div className="px-5 py-5">
            <EmptyState message="No exam attempts match this class, period and exam type." />
          </div>
        ) : (
          <TableWrap>
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr>
                  <Th>Pupil</Th>
                  <Th>Exam</Th>
                  <Th>Class</Th>
                  <Th>Mode</Th>
                  <Th>Identity</Th>
                  <Th>Score</Th>
                  <Th>Date</Th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((row) => (
                  <tr key={`${row.origin}:${row.id}`}>
                    <Td>
                      <span className="font-bold">{row.user?.user_name ?? '—'}</span>
                      <span className="block text-xs text-muted">{row.user?.user_email ?? ''}</span>
                    </Td>
                    <Td>{row.exam?.exam_name ?? '—'}{row.attemptNo && row.attemptNo > 1 ? <span className="block text-xs text-muted">Attempt {row.attemptNo}</span> : null}</Td>
                    <Td className="text-muted">{row.user?.class?.name ?? effectiveClass}</Td>
                    <Td>
                      <Pill tone={row.origin === 'OFFLINE' ? 'amber' : 'sky'}>
                        {row.origin === 'OFFLINE' ? 'Offline' : 'Online'}
                      </Pill>
                    </Td>
                    <Td>
                      {row.proctorPhotoUrl ? (
                        <button
                          type="button"
                          onClick={() => window.open(row.proctorPhotoUrl as string, '_blank', 'noopener')}
                          className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-xs font-bold text-brand-700 hover:border-brand-500"
                        >
                          <Camera size={12} /> View
                        </button>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </Td>
                    <Td>
                      <Pill
                        tone={
                          row.overallScore >= 75
                            ? 'emerald'
                            : row.overallScore < 40
                              ? 'rose'
                              : 'sky'
                        }
                      >
                        {Math.round(row.overallScore * 10) / 10}%
                      </Pill>
                    </Td>
                    <Td className="text-muted">{new Date(row.date).toLocaleString()}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      {results.loading ? (
        <LoadingSkeleton rows={5} />
      ) : results.error || !results.data ? (
        <ErrorState message={results.error ?? 'No data'} onRetry={results.reload} />
      ) : (
        <>
          <div className="hidden grid gap-4 sm:grid-cols-3">
            <StatTile label="Average" value={`${avg.toFixed(1)}%`} hint={`${effectiveClass} · ${term}`} />
            <StatTile label="Entries" value={String(data.length)} hint={session} />
            <StatTile label="Subjects" value={String(new Set(data.map((r) => r.subject)).size)} hint="In this selection" />
          </div>
    
        </>
      )}
    </div>
  );
};
