import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckSquare, ChevronLeft, Loader2, Paperclip, Search, Square } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Modal,
  Pagination,
  Pill,
} from '@/components/dashboard/DashboardUI';
import { apiGet, apiPost } from '@/lib/api';
import { useAcademicSettings } from '@/lib/academic';
import { usePagedList } from '@/lib/pagedQuery';
import { TERM_OPTIONS, sessionOptions } from '@/data/dashboard';

interface AttachQuestion {
  id: string;
  question: string;
  type: string;
  session?: string | null;
  term?: string | null;
  question_file?: string | null;
  subject?: { name: string } | null;
}

interface AttachSubject {
  id: string;
  name: string;
  code?: string | null;
  active?: boolean;
  count: number;
}

interface AttachOptions {
  session: string;
  term: string;
  total: number;
  subjects: AttachSubject[];
}

interface AttachResult {
  attached: number;
  alreadyAttached: number;
}

interface AttachQuestionsModalProps {
  open: boolean;
  onClose: () => void;
  examId: string;
  subjectId: string;
  classId: string;
  subjectName?: string;
  onAttached: (result: AttachResult) => void;
}

export const AttachQuestionsModal = (props: AttachQuestionsModalProps) => {
  if (!props.open) return null;
  return (
    <Modal open={props.open} onClose={props.onClose} title="Attach existing questions" size="xl">
      <AttachQuestionsBody {...props} />
    </Modal>
  );
};

const AttachQuestionsBody = ({
  examId,
  subjectId,
  classId,
  onClose,
  onAttached,
}: AttachQuestionsModalProps) => {
  const academic = useAcademicSettings();
  const currentSession = academic.data?.data.session ?? '';
  const currentTerm = academic.data?.data.term ?? '';
  const sessionChoices = useMemo(
    () =>
      [...new Set([currentSession, ...(academic.data?.data.sessionOptions ?? sessionOptions())].filter(Boolean))],
    [academic.data?.data.sessionOptions, currentSession],
  );

  const [sessionFilter, setSessionFilter] = useState('');
  const [termFilter, setTermFilter] = useState('');
  const [step, setStep] = useState<'subjects' | 'questions'>('subjects');
  const [selectedSubject, setSelectedSubject] = useState<AttachSubject | null>(null);
  const [subjectSearch, setSubjectSearch] = useState('');

  useEffect(() => {
    if (!sessionFilter && currentSession) setSessionFilter(currentSession);
    if (!termFilter && currentTerm) setTermFilter(currentTerm);
  }, [currentSession, currentTerm, sessionFilter, termFilter]);

  const sessionValue = sessionFilter || currentSession;
  const termValue = termFilter || currentTerm;

  const options = useQuery({
    queryKey: ['attach-options', examId, classId, sessionValue, termValue],
    queryFn: async () =>
      (await apiGet<AttachOptions>('/questions/attach-options', {
        classId: classId || undefined,
        session: sessionValue || undefined,
        term: termValue || undefined,
        excludeExamId: examId,
      })).data,
    enabled: Boolean(sessionValue && termValue),
  });

  const subjects = useMemo(() => {
    const needle = subjectSearch.trim().toLowerCase();
    return (options.data?.subjects ?? []).filter(
      (subject) => !needle || subject.name.toLowerCase().includes(needle) || (subject.code ?? '').toLowerCase().includes(needle),
    );
  }, [options.data?.subjects, subjectSearch]);

  const changePeriod = (nextSession: string, nextTerm: string) => {
    setSessionFilter(nextSession);
    setTermFilter(nextTerm);
    setStep('subjects');
    setSelectedSubject(null);
  };

  if (step === 'questions' && selectedSubject) {
    return (
      <AttachQuestionList
        examId={examId}
        classId={classId}
        session={sessionValue}
        term={termValue}
        subject={selectedSubject}
        onBack={() => {
          setStep('subjects');
          setSelectedSubject(null);
        }}
        onAttached={onAttached}
        onClose={onClose}
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-muted">
        Questions are reused, not copied. Pick a subject first, then choose the questions to attach to this paper.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={sessionValue}
          onChange={(event) => changePeriod(event.target.value, termValue)}
          aria-label="Filter by session"
          className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
        >
          {sessionChoices.map((session) => (
            <option key={session} value={session}>{session}</option>
          ))}
        </select>
        <select
          value={termValue}
          onChange={(event) => changePeriod(sessionValue, event.target.value)}
          aria-label="Filter by term"
          className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
        >
          {TERM_OPTIONS.map((term) => (
            <option key={term} value={term}>{term}</option>
          ))}
        </select>
        <Pill tone="emerald">
          {sessionValue || 'Session'} · {termValue || 'Term'}
        </Pill>
        <span className="ml-auto inline-flex items-center rounded border border-line bg-cream px-3 py-2 text-xs font-bold text-brand-800">
          {options.data?.total ?? 0} question(s) available
        </span>
      </div>

      <label className="relative block">
        <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={subjectSearch}
          onChange={(event) => setSubjectSearch(event.target.value)}
          placeholder="Search subjects…"
          aria-label="Search subjects"
          className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
        />
      </label>

      {options.isPending ? (
        <LoadingSkeleton rows={4} />
      ) : options.isError ? (
        <ErrorState message="Could not load subjects and question counts" onRetry={() => options.refetch()} />
      ) : subjects.length === 0 ? (
        <EmptyState
          message={
            subjectSearch
              ? 'No subjects match your search.'
              : 'No attachable questions were found for this class and period.'
          }
        />
      ) : (
        <ul className="max-h-[50vh] divide-y divide-line overflow-y-auto rounded border border-line">
          {subjects.map((subject) => (
            <li key={subject.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject(subject);
                  setStep('questions');
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-brand-50/60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-extrabold text-brand-700">
                  {subject.code?.slice(0, 3).toUpperCase() || subject.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-bold text-ink">{subject.name}</span>
                    {subject.id === subjectId && <Pill tone="sky">Current paper</Pill>}
                    {subject.active === false && <Pill tone="amber">Inactive</Pill>}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {subject.count} attachable question{subject.count === 1 ? '' : 's'}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-bold text-brand-700">Open →</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-3">
        <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
          Cancel
        </button>
      </div>
    </div>
  );
};

const AttachQuestionList = ({
  examId,
  classId,
  session,
  term,
  subject,
  onBack,
  onClose,
  onAttached,
}: {
  examId: string;
  classId: string;
  session: string;
  term: string;
  subject: AttachSubject;
  onBack: () => void;
  onClose: () => void;
  onAttached: (result: AttachResult) => void;
}) => {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const questions = usePagedList<AttachQuestion>(
    ['attach-questions', examId, subject.id, classId, session, term, query],
    (page, limit) =>
      apiGet<AttachQuestion[]>('/questions', {
        subjectId: subject.id,
        classId: classId || undefined,
        session,
        term,
        includeCommon: 1,
        excludeExamId: examId,
        searchTerm: query || undefined,
        page,
        limit,
      }),
  );

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleAll = () => {
    const rows = questions.rows;
    if (rows.length > 0 && rows.every((row) => picked.has(row.id))) {
      setPicked(new Set());
    } else {
      setPicked((prev) => {
        const next = new Set(prev);
        rows.forEach((row) => next.add(row.id));
        return next;
      });
    }
  };

  const attach = async () => {
    if (!picked.size) {
      setError('Select at least one question from the bank.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await apiPost<AttachResult>(`/exams/${examId}/questions`, { questionIds: [...picked] });
      onAttached(response.data);
      onClose();
    } catch (err: any) {
      setError(err?.message ?? 'Could not attach the selected questions to this exam.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center rounded border border-line px-3 text-xs font-bold text-muted hover:border-brand-500 hover:text-brand-700"
        >
          <ChevronLeft size={14} className="mr-1" /> Subjects
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{subject.name}</p>
          <p className="text-xs text-muted">{session} · {term} · {questions.total} question(s)</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <form
          className="flex min-w-0 flex-1 gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search);
            questions.resetPage();
          }}
        >
          <label className="relative min-w-0 flex-1">
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search question text…"
              aria-label="Search the question bank"
              className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
          <button type="submit" className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700">
            Search
          </button>
        </form>
        <button
          type="button"
          onClick={toggleAll}
          disabled={questions.rows.length === 0}
          className="min-h-11 rounded border border-line px-4 text-xs font-bold text-muted hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
        >
          {questions.rows.length > 0 && questions.rows.every((row) => picked.has(row.id)) ? 'Clear page' : 'Select page'}
        </button>
      </div>

      {questions.isPending ? (
        <LoadingSkeleton rows={5} />
      ) : questions.isError ? (
        <ErrorState message="Could not load questions from the bank" onRetry={() => questions.refetch()} />
      ) : questions.rows.length === 0 ? (
        <EmptyState
          message={
            query
              ? 'No reusable questions match this search.'
              : 'Every question for this subject and period is already attached to this paper.'
          }
        />
      ) : (
        <ul className="max-h-[48vh] divide-y divide-line overflow-y-auto rounded border border-line">
          {questions.rows.map((question, index) => {
            const checked = picked.has(question.id);
            return (
              <li key={question.id}>
                <button
                  type="button"
                  onClick={() => toggle(question.id)}
                  aria-pressed={checked}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                    checked ? 'bg-brand-50' : 'bg-white hover:bg-cream'
                  }`}
                >
                  <span className={`mt-0.5 shrink-0 ${checked ? 'text-brand-700' : 'text-muted'}`}>
                    {checked ? <CheckSquare size={17} aria-hidden="true" /> : <Square size={17} aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-ink">
                      <span className="mr-2 text-muted">Q{(questions.page - 1) * questions.limit + index + 1}.</span>
                      {question.question}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <Pill tone="sky">{question.type.replace(/_/g, ' ')}</Pill>
                      {question.session && <span>{question.session}</span>}
                      {question.term && <span>· {question.term}</span>}
                      {question.question_file?.trim() && (
                        <span className="inline-flex items-center gap-1 text-brand-700">
                          <Paperclip size={11} aria-hidden="true" /> attachment
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-line bg-cream px-4 py-3 text-xs text-muted">
        <span><strong className="text-ink">{picked.size}</strong> question(s) selected</span>
        <span>{questions.total} question(s) available</span>
      </div>

      {error && (
        <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      {questions.total > questions.limit && (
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
      )}

      <div className="flex gap-3">
        <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
          Cancel
        </button>
        <button
          type="button"
          onClick={attach}
          disabled={busy || picked.size === 0}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? (
            <>
              <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Attaching…
            </>
          ) : (
            <>
              <Paperclip size={15} aria-hidden="true" /> Attach {picked.size || ''} question{picked.size === 1 ? '' : 's'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};
