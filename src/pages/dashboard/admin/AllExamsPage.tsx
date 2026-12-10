import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, PageHeader, Pagination, Pill } from '@/components/dashboard/DashboardUI';
import { useResource } from '@/context/AuthContext';
import { apiGet } from '@/lib/api';
import { usePagedList } from '@/lib/pagedQuery';
import type { ClassItem, ExamItem } from '@/data/dashboard';
import { ROUTES } from '@/routes/paths';
import { ChevronRight, Clock, FileText, Layers, Users } from 'lucide-react';
import { EXAM_TYPE_OPTIONS, ExamTypeBadge, examClassIds } from './exam-builder/ExamTypeBadge';

export const AllExamsPage = () => {
  const [classFilter, setClassFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const classes = useResource<ClassItem[]>('/classes', { limit: 200 });
  const exams = usePagedList<ExamItem>(
    ['all-exams', classFilter, query],
    (page, limit) =>
      apiGet<ExamItem[]>('/exams', { classId: classFilter || undefined, searchTerm: query || undefined, page, limit }),
  );
  const rows = typeFilter ? exams.rows.filter((exam) => exam.exam_type === typeFilter) : exams.rows;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Exam & Test · Shared papers"
        title="All Exams"
        text="Every paper in the workspace. A shared paper keeps one set of subjects and questions while several classes sit their own offering."
      />
      <Card>
        <CardHead title="All exams" sub={`${exams.total} shown`} />
        <form
          className="flex flex-wrap gap-2 border-b border-line px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(search);
            exams.resetPage();
          }}
        >
          <select
            value={classFilter}
            onChange={(e) => { setClassFilter(e.target.value); exams.resetPage(); }}
            aria-label="Filter by class"
            className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
          >
            <option value="">All classes</option>
            {(classes.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by exam type"
            className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
          >
            <option value="">All exam types</option>
            {EXAM_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search exam name…" className="min-h-11 w-full max-w-xs rounded border border-line px-3 text-sm outline-none focus:border-brand-500" />
          <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">Search</button>
          {(search || classFilter || typeFilter) && (
            <button type="button" onClick={() => { setSearch(''); setQuery(''); setClassFilter(''); setTypeFilter(''); exams.resetPage(); }} className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Reset
            </button>
          )}
        </form>
        {exams.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={5} /></div>
        ) : exams.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load exams" onRetry={() => exams.refetch()} /></div>
        ) : rows.length === 0 ? (
          <div className="px-5 py-5"><EmptyState message={query || classFilter || typeFilter ? 'No exams match your filters.' : 'No exams found. Create one from a class page.'} /></div>
        ) : (
          <>
            <ul className={`divide-y divide-line transition-opacity ${exams.isFetching ? 'opacity-60' : ''}`}>
              {rows.map((exam) => {
                const offeredClassIds = examClassIds(exam);
                const classCount = Math.max(offeredClassIds.length, 1);
                const classNames = [...new Set([
                  ...(exam.offerings ?? []).map((offering) => offering.class?.name).filter(Boolean),
                  exam.class?.name,
                ].filter(Boolean))] as string[];
                // Legacy class route needs a concrete classId; prefer the first offering.
                const linkClassId = exam.offerings?.find((offering) => offering.classId)?.classId ?? exam.classId;
                return (
                  <li key={exam.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <Link to={linkClassId ? `/dashboard/admin/exams/${linkClassId}/${exam.id}` : ROUTES.adminExams} className="group flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 group-hover:bg-brand-500 group-hover:text-white">
                        <FileText size={18} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-display text-base font-extrabold group-hover:text-brand-700">{exam.exam_name}</span>
                          <ExamTypeBadge type={exam.exam_type} />
                          {classCount > 1 && <Pill tone="sky">Shared paper · {classCount} classes</Pill>}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                          <span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden="true" /> {exam.minutes} mins</span>
                          <span>· {exam._count?.subjects ?? 0} subjects</span>
                          <span>· {exam._count?.questions ?? 0} questions</span>
                          <span>· {exam._count?.results ?? 0} results</span>
                          <span>· <Layers size={11} aria-hidden="true" className="inline" /> {classCount} offering(s)</span>
                          {(exam.session || exam.term) && (
                            <span>· {exam.session ?? 'All sessions'}{exam.term ? ` · ${exam.term}` : ''}</span>
                          )}
                        </span>
                        {classNames.length > 0 && (
                          <span className="mt-1 flex items-center gap-1 truncate text-[11px] font-semibold text-muted">
                            <Users size={11} aria-hidden="true" className="shrink-0" /> {classNames.join(', ')}
                          </span>
                        )}
                      </span>
                      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted group-hover:text-brand-700" />
                    </Link>
                    {exam.visible === false && <Pill tone="amber">Hidden</Pill>}
                  </li>
                );
              })}
            </ul>
            <Pagination
              total={exams.total}
              page={exams.page}
              pageCount={exams.pageCount}
              limit={exams.limit}
              onPage={exams.setPage}
              onLimit={exams.setLimit}
              disabled={exams.isFetching}
              noun="exam(s)"
            />
          </>
        )}
      </Card>
    </div>
  );
};
