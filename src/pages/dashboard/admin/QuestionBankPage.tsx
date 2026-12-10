import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, PageHeader, Pagination, Pill } from '@/components/dashboard/DashboardUI';
import { useResource } from '@/context/AuthContext';
import { apiGet } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';
import { usePagedList } from '@/lib/pagedQuery';
import type { ClassItem, SubjectItem } from '@/data/dashboard';
import { TERM_OPTIONS, sessionOptions } from '@/data/dashboard';
import { ROUTES } from '@/routes/paths';
import { ArrowLeft, BookOpen, HelpCircle, Library } from 'lucide-react';

interface BankGroup {
  session: string;
  term: string;
  count: number;
}

interface BankQuestion {
  id: string;
  question: string;
  type: string;
  session?: string | null;
  term?: string | null;
  examId?: string | null;
  exam?: { id?: string; exam_name: string } | null;
  subject?: { id?: string; name: string } | null;
  class?: { id?: string; name: string } | null;
  examLinks?: Array<{ examId?: string }> | null;
  _count?: { examLinks?: number };
}

const linkedCountOf = (question: BankQuestion) => {
  const ids = new Set<string>();
  if (question.examId) ids.add(question.examId);
  for (const link of question.examLinks ?? []) {
    if (link.examId) ids.add(link.examId);
  }
  return Math.max(ids.size, question._count?.examLinks ?? 0);
};

export const QuestionBankPage = () => {
  const academic = useAcademicSettings();
  const currentSession = academic.data?.data.session ?? '';
  const currentTerm = academic.data?.data.term ?? '';
  const groupsQuery = useResource<BankGroup[]>('/questions/bank');
  const subjects = useResource<SubjectItem[]>('/subjects', { limit: 200 });
  const classes = useResource<ClassItem[]>('/classes', { limit: 200 });

  const [subjectFilter, setSubjectFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sessionFilter, setSessionFilter] = useState('all');
  const [termFilter, setTermFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  const sessions = (groupsQuery.data ?? []).map((group) => group.session);
  const sessionChoices = [...new Set([
    currentSession,
    ...(academic.data?.data.sessionOptions ?? sessionOptions()),
    ...sessions,
  ].filter(Boolean))];
  const termChoices = [...new Set([
    currentTerm,
    ...TERM_OPTIONS,
    ...(groupsQuery.data ?? []).map((group) => group.term),
  ].filter(Boolean))];

  const questions = usePagedList<BankQuestion>(
    ['question-bank', subjectFilter, classFilter, sessionFilter, termFilter, query],
    (page, limit) =>
      apiGet<BankQuestion[]>('/questions', {
        subjectId: subjectFilter || undefined,
        classId: classFilter || undefined,
        session: sessionFilter,
        term: termFilter,
        searchTerm: query || undefined,
        page,
        limit,
      }),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Exam & Test · Reusable questions"
        title="Question Bank"
        text="A reusable library, not a single exam's list. Filter by subject, class, session or term, then attach questions to any paper without copying them."
        actions={
          <Link
            to={ROUTES.adminAllQuestions}
            className="inline-flex min-h-11 items-center rounded border border-line bg-white px-4 py-2.5 text-sm font-bold hover:border-brand-500 hover:text-brand-700"
          >
            <ArrowLeft aria-hidden="true" size={15} className="mr-2" /> All Questions
          </Link>
        }
      />

      <div className="flex items-start gap-3 border border-line bg-cream px-4 py-3 text-xs leading-relaxed text-muted">
        <Library size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-brand-700" />
        <p>
          <b className="text-ink">Shared by design.</b> A question can be attached to several papers.
          The badges below show whether a question is unattached, attached to one paper, or shared
          across multiple papers.
        </p>
      </div>

      <Card>
        <CardHead
          title="Library questions"
          sub={`${questions.total} shown · ${(groupsQuery.data ?? []).length} session/term group(s)`}
        />
        <form
          className="flex flex-wrap gap-2 border-b border-line px-5 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search);
            questions.resetPage();
          }}
        >
          <select
            value={subjectFilter}
            onChange={(event) => { setSubjectFilter(event.target.value); questions.resetPage(); }}
            aria-label="Filter by subject"
            className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
          >
            <option value="">All subjects</option>
            {(subjects.data ?? []).map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
          <select
            value={classFilter}
            onChange={(event) => { setClassFilter(event.target.value); questions.resetPage(); }}
            aria-label="Filter by class"
            className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
          >
            <option value="">All classes</option>
            {(classes.data ?? []).map((cls) => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
          <select
            value={sessionFilter}
            onChange={(event) => { setSessionFilter(event.target.value); questions.resetPage(); }}
            aria-label="Filter by session"
            className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
          >
            <option value="all">All sessions</option>
            {sessionChoices.map((session) => (
              <option key={session} value={session}>{session}</option>
            ))}
          </select>
          <select
            value={termFilter}
            onChange={(event) => { setTermFilter(event.target.value); questions.resetPage(); }}
            aria-label="Filter by term"
            className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
          >
            <option value="all">All terms</option>
            {termChoices.map((term) => (
              <option key={term} value={term}>{term}</option>
            ))}
          </select>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search question text…"
            aria-label="Search questions"
            className="min-h-11 w-full max-w-xs rounded border border-line px-3 text-sm outline-none focus:border-brand-500"
          />
          <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">Search</button>
          {(search || subjectFilter || classFilter || sessionFilter !== 'all' || termFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setQuery('');
                setSubjectFilter('');
                setClassFilter('');
                setSessionFilter('all');
                setTermFilter('all');
                questions.resetPage();
              }}
              className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
            >
              Reset
            </button>
          )}
        </form>

        {questions.isPending ? (
          <div className="px-5 py-5"><LoadingSkeleton rows={5} /></div>
        ) : questions.isError ? (
          <div className="px-5 py-5"><ErrorState message="Could not load the question bank" onRetry={() => questions.refetch()} /></div>
        ) : questions.rows.length === 0 ? (
          <div className="px-5 py-5">
            <EmptyState message={query || subjectFilter || classFilter || sessionFilter !== 'all' || termFilter !== 'all' ? 'No questions match these library filters.' : 'No questions in the bank yet. Add questions from a subject page or attach existing ones to a paper.'} />
          </div>
        ) : (
          <>
            <ul className={`divide-y divide-line transition-opacity ${questions.isFetching ? 'opacity-60' : ''}`}>
              {questions.rows.map((question, index) => {
                const linkedCount = linkedCountOf(question);
                return (
                  <li key={question.id} className="flex items-start gap-3 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                      <HelpCircle size={16} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-ink">
                        <span className="mr-2 text-muted">Q{(questions.page - 1) * questions.limit + index + 1}.</span>
                        {question.question}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <Pill tone="sky">{question.type.replace(/_/g, ' ')}</Pill>
                        <Pill tone={linkedCount > 1 ? 'violet' : linkedCount === 1 ? 'emerald' : 'amber'}>
                          {linkedCount > 1 ? `Shared · ${linkedCount} papers` : linkedCount === 1 ? 'Attached · 1 paper' : 'Unattached'}
                        </Pill>
                        {question.subject?.name && (
                          <span className="inline-flex items-center gap-1"><BookOpen size={11} aria-hidden="true" /> {question.subject.name}</span>
                        )}
                        {question.class?.name && <span>· {question.class.name}</span>}
                        {question.session && <span>· {question.session}</span>}
                        {question.term && <span>· {question.term}</span>}
                        {question.exam?.exam_name && linkedCount <= 1 && <span>· {question.exam.exam_name}</span>}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <Pagination
              total={questions.total}
              page={questions.page}
              pageCount={questions.pageCount}
              limit={questions.limit}
              onPage={questions.setPage}
              onLimit={questions.setLimit}
              disabled={questions.isFetching}
              noun="question(s)"
            />
          </>
        )}
      </Card>
    </div>
  );
};
