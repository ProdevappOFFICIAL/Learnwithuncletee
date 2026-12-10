import { useMemo, useState } from 'react';
import { CheckSquare, Loader2, Paperclip, Search, Square } from 'lucide-react';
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
  examId?: string | null;
  exam?: { id?: string; exam_name: string } | null;
  subject?: { name: string } | null;
  class?: { name: string } | null;
  question_file?: string | null;
  examLinks?: Array<{ examId?: string }> | null;
  _count?: { examLinks?: number };
}

interface AttachQuestionsModalProps {
  open: boolean;
  onClose: () => void;
  examId: string;
  subjectId: string;
  classId: string;
  subjectName?: string;
  existingIds?: string[];
  onAttached: (count: number) => void;
}

export const AttachQuestionsModal = (props: AttachQuestionsModalProps) => {
  if (!props.open) return null;
  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      title={`Attach existing questions${props.subjectName ? ` — ${props.subjectName}` : ''}`}
      size="xl"
    >
      <AttachQuestionsBody {...props} />
    </Modal>
  );
};

const AttachQuestionsBody = ({
  examId,
  subjectId,
  classId,
  existingIds = [],
  onClose,
  onAttached,
}: AttachQuestionsModalProps) => {
  const academic = useAcademicSettings();
  const currentSession = academic.data?.data.session ?? '';
  const sessionChoices = useMemo(
    () =>
      [...new Set([currentSession, ...(academic.data?.data.sessionOptions ?? sessionOptions())].filter(Boolean))],
    [academic.data?.data.sessionOptions, currentSession],
  );

  const [sessionFilter, setSessionFilter] = useState('all');
  const [termFilter, setTermFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const questions = usePagedList<AttachQuestion>(
    ['attach-questions', examId, subjectId, classId, sessionFilter, termFilter, query],
    (page, limit) =>
      apiGet<AttachQuestion[]>('/questions', {
        subjectId,
        classId,
        session: sessionFilter,
        term: termFilter,
        searchTerm: query || undefined,
        page,
        limit,
      }),
  );

  const existing = useMemo(() => {
    const ids = new Set(existingIds);
    for (const question of questions.rows) {
      if (question.examId === examId) ids.add(question.id);
      if (question.examLinks?.some((link) => link.examId === examId)) ids.add(question.id);
    }
    return ids;
  }, [existingIds, examId, questions.rows]);

  const rows = questions.rows.filter((question) => !existing.has(question.id));

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleAll = () => {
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
      await apiPost(`/exams/${examId}/questions`, { questionIds: [...picked] });
      onAttached(picked.size);
      onClose();
    } catch (err: any) {
      setError(err?.message ?? 'Could not attach the selected questions to this exam.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-muted">
        Questions are reused, not copied. Attaching a question links this paper to the existing row in
        the <b className="text-ink">Question Bank</b>, so edits stay in one place.
      </p>

      <div className="flex flex-wrap gap-2">
        <select
          value={sessionFilter}
          onChange={(event) => {
            setSessionFilter(event.target.value);
            setPicked(new Set());
            questions.resetPage();
          }}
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
          onChange={(event) => {
            setTermFilter(event.target.value);
            setPicked(new Set());
            questions.resetPage();
          }}
          aria-label="Filter by term"
          className="min-h-11 rounded border border-line bg-white px-3 text-sm font-semibold"
        >
          <option value="all">All terms</option>
          {TERM_OPTIONS.map((term) => (
            <option key={term} value={term}>{term}</option>
          ))}
        </select>
        <form
          className="flex min-w-0 flex-1 gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search);
            questions.resetPage();
          }}
        >
          <label className="relative min-w-0 flex-1">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search question text…"
              aria-label="Search the question bank"
              className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 rounded bg-brand-900 px-4 text-sm font-bold text-white hover:bg-brand-700"
          >
            Search
          </button>
        </form>
        <button
          type="button"
          onClick={toggleAll}
          disabled={rows.length === 0}
          className="min-h-11 rounded border border-line px-4 text-xs font-bold text-muted hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
        >
          {rows.length > 0 && rows.every((row) => picked.has(row.id)) ? 'Clear page' : 'Select page'}
        </button>
      </div>

      {questions.isPending ? (
        <LoadingSkeleton rows={5} />
      ) : questions.isError ? (
        <ErrorState message="Could not load questions from the bank" onRetry={() => questions.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          message={
            query || sessionFilter !== 'all' || termFilter !== 'all'
              ? 'No reusable questions match these filters.'
              : 'No unattached questions found for this subject and class.'
          }
        />
      ) : (
        <ul className="max-h-[48vh] divide-y divide-line overflow-y-auto rounded border border-line">
          {rows.map((question, index) => {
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
                      {question.exam?.exam_name && <span>· from {question.exam.exam_name}</span>}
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
        <span>
          <strong className="text-ink">{picked.size}</strong> question(s) selected
        </span>
        <span>{questions.total} question(s) match</span>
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
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
        >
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
