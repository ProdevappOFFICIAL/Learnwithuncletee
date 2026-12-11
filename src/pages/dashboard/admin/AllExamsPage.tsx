import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, PageHeader, Pagination } from '@/components/dashboard/DashboardUI';
import { apiGet } from '@/lib/api';
import { usePagedList } from '@/lib/pagedQuery';
import type { ExamItem } from '@/data/dashboard';
import { ROUTES } from '@/routes/paths';
import { ChevronRight, Clock, FileText } from 'lucide-react';
import { EXAM_TYPE_OPTIONS, ExamTypeBadge } from './exam-builder/ExamTypeBadge';

export const AllExamsPage = () => {
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const exams = usePagedList<ExamItem>(
    ['all-exams', query],
    (page, limit) =>
      apiGet<ExamItem[]>('/exams', { searchTerm: query || undefined, page, limit }),
  );
  const rows = typeFilter ? exams.rows.filter((exam) => exam.exam_type === typeFilter) : exams.rows;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Exam & Test · Shared papers"
        title="All Exams"
        text="Every paper for the current school period. Open a paper to manage its subjects and questions."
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
          {(search || typeFilter) && (
            <button type="button" onClick={() => { setSearch(''); setQuery(''); setTypeFilter(''); exams.resetPage(); }} className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Reset
            </button>
          )}
        </form>
        {exams.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={5} /></div>
        ) : exams.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load exams" onRetry={() => exams.refetch()} /></div>
        ) : rows.length === 0 ? (
          <div className="px-5 py-5"><EmptyState message={query || typeFilter ? 'No exams match your filters.' : 'No exams found. Create one from a class page.'} /></div>
        ) : (
          <>
            <ul className={`divide-y divide-line transition-opacity ${exams.isFetching ? 'opacity-60' : ''}`}>
              {rows.map((exam) => {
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
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                          <span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden="true" /> {exam.minutes} mins</span>
                          <span>· {exam._count?.subjects ?? 0} subjects</span>
                          <span>· {exam._count?.questions ?? 0} questions</span>
                          <span>· {exam._count?.results ?? 0} results</span>
                        </span>
                      </span>
                      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted group-hover:text-brand-700" />
                    </Link>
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
