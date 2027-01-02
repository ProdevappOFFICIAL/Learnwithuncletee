import { Link, useParams } from 'react-router-dom';
import { ChevronRight, FileQuestion, Layers, Sparkles } from 'lucide-react';
import { ROUTES } from '@/routes/paths';
import { useElearnStaffList } from '@/components/elearn-admin/ElearnAdminUI';
import { useElearnPagedList } from '@/components/elearn-admin/ElearnListUI';
import { PageHeader, ErrorBanner, btnGhost } from '@/components/elearn-admin/ElearnAdminUI';
import { ElearnListSkeleton } from '@/components/ui/PageSkeletons';

export const ElearnSubjectLandingPage = () => {
  const { examTypeId, yearId, subjectSlug } = useParams<{
    examTypeId: string;
    yearId: string;
    subjectSlug: string;
  }>();
  const { data: examTypes = [] } = useElearnStaffList<any>('/exam-types');
  const { data: years = [] } = useElearnStaffList<any>(
    examTypeId ? `/exam-types/${examTypeId}/years` : null,
  );
  const { data: subjects = [] } = useElearnStaffList<any>(
    examTypeId && yearId
      ? `/question-bank/subjects?examTypeId=${encodeURIComponent(examTypeId)}&yearId=${encodeURIComponent(yearId)}`
      : null,
  );
  const examType = examTypes.find((item: any) => item.id === examTypeId);
  const year = years.find((item: any) => item.id === yearId);
  const subject = subjects.find((item: any) => item.slug === subjectSlug);

  const shared = useElearnPagedList<any>(
    ['elearn-shared-count', examTypeId ?? '', yearId ?? '', subjectSlug ?? ''],
    '/shared-contents',
    { subjectSlug, examTypeId, examYearId: yearId },
    { initialLimit: 1 },
  );

  const base = `${ROUTES.elearnQuestions}/${examTypeId}/${yearId}/${subjectSlug}`;
  const questionCount = Number(subject?.questionCount) || 0;
  const questionCounts = subject?.questionCounts ?? { objective: 0, theory: 0, practical: 0, total: questionCount };

  return (
    <div>
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-muted" aria-label="Breadcrumb">
        <Link to={ROUTES.elearnQuestions} className="text-brand-700 hover:underline">Question Bank</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link to={`${ROUTES.elearnQuestions}/${examTypeId}`} className="text-brand-700 hover:underline">
          {examType?.name ?? 'Exam type'}
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link to={`${ROUTES.elearnQuestions}/${examTypeId}/${yearId}`} className="text-brand-700 hover:underline">
          {year ? String(year.label ?? year.year) : 'Exam year'}
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span className="text-ink">{subject?.name ?? subjectSlug}</span>
      </nav>

      <PageHeader
        eyebrow="Question Bank"
        title={`${subject?.name ?? subjectSlug} · ${examType?.name ?? 'Exam'} ${year?.label ?? year?.year ?? ''}`}
        description="Choose what to manage for this subject and year. Shared Questions are passages, diagrams, tables or data reused by several questions."
        action={
          <Link to={`${base}/scan`} className={btnGhost}>
            <Sparkles size={14} aria-hidden="true" /> Scan pages with AI
          </Link>
        }
      />
      <ErrorBanner message={shared.isError ? 'Could not load shared question count.' : null} />

      <div className="grid gap-4 md:grid-cols-2">
        <Link
          to={`${base}/questions`}
          className="group flex flex-col rounded border border-line bg-white p-5 transition hover:border-brand-400 hover:shadow-sm"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded bg-brand-50 text-brand-700">
            <FileQuestion size={24} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-extrabold text-ink group-hover:text-brand-800">Questions</h2>
          <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
            Manage all {examType?.name ?? 'exam'} questions for this subject and year — add, edit, import from another year,
            assign topics and shared materials, or review drafts created by the AI scanner.
          </p>
          <div className="mt-4 border-t border-line pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800">
                Objective {Number(questionCounts.objective) || 0}
              </span>
              <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                Theory {Number(questionCounts.theory) || 0}
              </span>
              <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-sky-800">
                Practical {Number(questionCounts.practical) || 0}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-xs font-extrabold text-brand-800">
                {questionCount} question{questionCount === 1 ? '' : 's'} total
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-700">
                Open questions <ChevronRight size={14} aria-hidden="true" />
              </span>
            </div>
          </div>
        </Link>

        <Link
          to={`${base}/shared`}
          className="group flex flex-col rounded border border-line bg-white p-5 transition hover:border-brand-400 hover:shadow-sm"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded bg-amber-50 text-amber-700">
            <Layers size={24} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-extrabold text-ink group-hover:text-brand-800">Shared Questions</h2>
          <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
            Create a reusable passage, diagram, table or data set once, then assign several questions to it so students see
            the shared material automatically without repeating it.
          </p>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
            <span className="text-xs font-extrabold text-amber-800">
              {shared.isPending ? 'Loading…' : `${shared.total} shared question${shared.total === 1 ? '' : 's'} this year`}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-700">
              Open shared questions <ChevronRight size={14} aria-hidden="true" />
            </span>
          </div>
        </Link>
      </div>

      {shared.isPending && (
        <div className="mt-4">
          <ElearnListSkeleton rows={3} filters={false} />
        </div>
      )}
    </div>
  );
};
