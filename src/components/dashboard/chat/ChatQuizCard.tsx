import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList, Trophy, X } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';

interface QuizQuestion {
  id: string;
  prompt: string;
  points: number;
  options: Array<{ id: string; text: string }>;
  correctOptionId?: string;
}

interface QuizAttempt {
  answers: Array<{ questionId: string; optionId: string; correct?: boolean; points?: number }>;
  score: number;
  maxScore: number;
  submittedAt: string;
}

interface LeaderboardRow {
  rank: number;
  userId: string;
  userName: string;
  score: number;
  maxScore: number;
  submittedAt: string;
  isMe: boolean;
}

export interface QuizState {
  id: string;
  conversationId: string;
  title: string;
  timeLimitSec: number | null;
  canManage: boolean;
  isStudent: boolean;
  questions: QuizQuestion[];
  attemptCount: number;
  maxScore: number;
  leaderboard: LeaderboardRow[];
  myAttempt: QuizAttempt | null;
}

interface QuizResponses {
  quiz: { id: string; title: string; questions: QuizQuestion[] };
  attempts: Array<{
    userId: string;
    userName: string;
    score: number;
    maxScore: number;
    submittedAt: string;
    answers: Array<{ questionId: string; optionId: string; correct?: boolean; points?: number }>;
  }>;
  leaderboard: LeaderboardRow[];
}

const optionText = (question: QuizQuestion, optionId: string) =>
  question.options.find((option) => option.id === optionId)?.text ?? '—';

export function ChatQuizCard({ quizId }: { quizId: string }) {
  const qc = useQueryClient();
  const quizQuery = useQuery({
    queryKey: ['chat-quiz', quizId],
    queryFn: async () => (await apiGet<QuizState>(`/chat/quizzes/${quizId}`)).data,
    enabled: Boolean(quizId),
    staleTime: 15_000,
    retry: false,
  });
  const quiz = quizQuery.data;
  const [modalOpen, setModalOpen] = useState(false);
  const [responsesOpen, setResponsesOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const responses = useQuery({
    queryKey: ['chat-quiz-responses', quizId],
    queryFn: async () => (await apiGet<QuizResponses>(`/chat/quizzes/${quizId}/responses`)).data,
    enabled: responsesOpen,
    retry: false,
  });

  const review = useMemo(() => {
    if (!quiz?.myAttempt) return null;
    return quiz.questions.map((question) => {
      const answer = quiz.myAttempt!.answers.find((item) => item.questionId === question.id);
      return {
        question,
        selectedOptionId: answer?.optionId ?? '',
        correct: Boolean(answer?.correct),
      };
    });
  }, [quiz]);

  if (quizQuery.isPending) {
    return (
      <div className="mt-1 w-[260px] max-w-full rounded-xl border border-line bg-white p-3 text-xs text-muted sm:w-[340px]">
        Loading quiz…
      </div>
    );
  }
  if (quizQuery.isError || !quiz) {
    return (
      <div className="mt-1 w-[260px] max-w-full rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 sm:w-[340px]">
        Could not load this quiz.
      </div>
    );
  }

  const submit = async () => {
    if (quiz.questions.some((question) => !answers[question.id])) {
      setError('Answer every question before submitting.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await apiPost<{ quiz: QuizState }>(`/chat/quizzes/${quiz.id}/attempts`, {
        answers: quiz.questions.map((question) => ({
          questionId: question.id,
          optionId: answers[question.id],
        })),
      });
      qc.setQueryData(['chat-quiz', quiz.id], response.data.quiz);
    } catch (err: any) {
      setError(err?.message ?? 'Could not submit your quiz');
    } finally {
      setBusy(false);
    }
  };

  const openQuiz = () => {
    setError(null);
    setAnswers({});
    setModalOpen(true);
  };

  return (
    <>
      <div className="mt-1 w-[280px] max-w-full rounded-xl border border-line bg-white p-3 text-left text-ink shadow-sm sm:w-[350px]">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-700">
            <ClipboardList size={12} aria-hidden="true" /> Quick quiz
          </p>
          <span className="text-[10px] font-semibold text-muted">
            {quiz.questions.length} question{quiz.questions.length === 1 ? '' : 's'}
            {quiz.timeLimitSec ? ` · ${Math.round(quiz.timeLimitSec / 60) || 1} min` : ''}
          </span>
        </div>
        <p className="mt-1.5 text-sm font-extrabold leading-snug text-ink">{quiz.title}</p>
        {quiz.myAttempt && (
          <p className="mt-2 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-800">
            Your score: {quiz.myAttempt.score}/{quiz.myAttempt.maxScore}
          </p>
        )}
        <div className="mt-2.5">
          <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-muted">
            <Trophy size={11} aria-hidden="true" /> Leaderboard
          </p>
          {quiz.leaderboard.length === 0 ? (
            <p className="mt-1 text-[11px] text-muted">No attempts yet.</p>
          ) : (
            <ol className="mt-1 space-y-1">
              {quiz.leaderboard.slice(0, 5).map((row) => (
                <li
                  key={row.userId}
                  className={`flex items-center justify-between gap-2 rounded px-1.5 py-1 text-[11px] ${
                    row.isMe ? 'bg-brand-50 font-bold text-brand-800' : 'text-ink'
                  }`}
                >
                  <span className="min-w-0 truncate">
                    {row.rank}. {row.userName}
                    {row.isMe ? ' (you)' : ''}
                  </span>
                  <span className="shrink-0 font-bold">
                    {row.score}/{row.maxScore}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {quiz.isStudent && !quiz.myAttempt && (
            <button
              type="button"
              onClick={openQuiz}
              className="rounded bg-brand-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-brand-700"
            >
              Start quiz
            </button>
          )}
          {quiz.isStudent && quiz.myAttempt && (
            <button
              type="button"
              onClick={openQuiz}
              className="rounded border border-brand-300 bg-brand-50 px-3 py-1.5 text-[11px] font-bold text-brand-800 hover:border-brand-500"
            >
              View my answers
            </button>
          )}
          {quiz.canManage && (
            <button
              type="button"
              onClick={() => setResponsesOpen(true)}
              className="rounded border border-line px-3 py-1.5 text-[11px] font-bold text-brand-800 hover:border-brand-500"
            >
              View responses ({quiz.attemptCount})
            </button>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close quiz"
            onClick={() => setModalOpen(false)}
            className="absolute inset-0 bg-brand-900/70"
          />
          <div className="relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">Quick quiz</p>
                <h3 className="font-display text-base font-extrabold text-ink">{quiz.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close quiz"
                className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              {quiz.myAttempt && review ? (
                <>
                  <div className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-extrabold text-brand-900">
                    You scored {quiz.myAttempt.score} / {quiz.myAttempt.maxScore}
                  </div>
                  {review.map((item, index) => {
                    const correctOptionId = item.question.correctOptionId;
                    return (
                      <div key={item.question.id} className="rounded-lg border border-line p-3 text-xs">
                        <p className="font-bold text-ink">
                          {index + 1}. {item.question.prompt}
                        </p>
                        <p className={`mt-1 font-semibold ${item.correct ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {item.correct ? 'Correct' : 'Incorrect'} · your answer: {optionText(item.question, item.selectedOptionId)}
                        </p>
                        {!item.correct && correctOptionId && (
                          <p className="mt-0.5 text-muted">
                            Correct answer: {optionText(item.question, correctOptionId)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </>
              ) : (
                <>
                  {quiz.questions.map((question, index) => (
                    <div key={question.id} className="rounded-lg border border-line p-3">
                      <p className="text-xs font-bold text-ink">
                        {index + 1}. {question.prompt}
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {question.options.map((option) => {
                          const active = answers[question.id] === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: option.id }))}
                              className={`flex w-full items-center gap-2 rounded border px-2.5 py-2 text-left text-xs font-semibold transition ${
                                active ? 'border-brand-500 bg-brand-50 text-brand-900' : 'border-line bg-cream hover:border-brand-300'
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                  active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white'
                                }`}
                              >
                                {active && <Check size={10} aria-hidden="true" />}
                              </span>
                              {option.text}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  {error && (
                    <p role="alert" className="text-xs font-semibold text-rose-700">
                      {error}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void submit()}
                    className="w-full rounded bg-brand-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {busy ? 'Submitting…' : 'Submit answers'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {responsesOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close quiz responses"
            onClick={() => setResponsesOpen(false)}
            className="absolute inset-0 bg-brand-900/70"
          />
          <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">Quiz responses</p>
                <h3 className="font-display text-base font-extrabold text-ink">{quiz.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setResponsesOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {responses.isPending ? (
                <p className="text-muted">Loading responses…</p>
              ) : responses.isError ? (
                <p className="font-semibold text-rose-700">Could not load responses.</p>
              ) : (
                <>
                  <div>
                    <p className="font-extrabold uppercase tracking-wide text-muted">Leaderboard</p>
                    <ol className="mt-1 space-y-1">
                      {(responses.data?.leaderboard ?? []).map((row) => (
                        <li key={row.userId} className="flex justify-between rounded bg-cream px-2 py-1.5">
                          <span className="font-semibold text-ink">
                            {row.rank}. {row.userName}
                          </span>
                          <span className="font-bold text-brand-800">
                            {row.score}/{row.maxScore}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <p className="font-extrabold uppercase tracking-wide text-muted">
                      Attempts ({(responses.data?.attempts ?? []).length})
                    </p>
                    <div className="mt-1 space-y-2">
                      {(responses.data?.attempts ?? []).map((attempt) => (
                        <div key={attempt.userId} className="rounded-lg border border-line p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold text-ink">{attempt.userName}</p>
                            <p className="font-bold text-brand-800">
                              {attempt.score}/{attempt.maxScore} ·{' '}
                              {new Date(attempt.submittedAt).toLocaleString()}
                            </p>
                          </div>
                          <ul className="mt-2 space-y-1">
                            {(responses.data?.quiz.questions ?? []).map((question, index) => {
                              const answer = attempt.answers.find((item) => item.questionId === question.id);
                              const selected = answer?.optionId ?? '';
                              const correct = selected === question.correctOptionId;
                              return (
                                <li key={question.id} className={correct ? 'text-emerald-800' : 'text-rose-800'}>
                                  {index + 1}. {question.prompt}: {optionText(question, selected)}{' '}
                                  {correct ? '✓' : `✗ (correct: ${optionText(question, question.correctOptionId ?? '')})`}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
