import { useEffect, useState } from 'react';
import { Plus, Trash2, Trophy, X } from 'lucide-react';

export interface QuizQuestionDraft {
  prompt: string;
  options: string[];
  correctIndex: number;
  points: number;
}

export interface QuizDraft {
  title: string;
  questions: QuizQuestionDraft[];
}

const blankQuestion = (): QuizQuestionDraft => ({
  prompt: '',
  options: ['', ''],
  correctIndex: 0,
  points: 1,
});

export function ChatQuizBuilderDialog({
  open,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (draft: QuizDraft) => void;
}) {
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState<QuizQuestionDraft[]>([blankQuestion()]);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setQuestions([blankQuestion()]);
    setLocalError(null);
  }, [open]);

  if (!open) return null;

  const updateQuestion = (index: number, patch: Partial<QuizQuestionDraft>) =>
    setQuestions((prev) => prev.map((question, i) => (i === index ? { ...question, ...patch } : question)));

  const validateBeforeSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      if (!title.trim()) throw new Error('Give the quiz a title.');
      const cleaned = questions.map((question, index) => {
        const prompt = question.prompt.trim();
        const options = question.options.map((option) => option.trim());
        if (!prompt) throw new Error(`Question ${index + 1} needs a prompt.`);
        if (options.length < 2 || options.some((option) => !option)) {
          throw new Error(`Question ${index + 1} needs at least two filled options.`);
        }
        if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
          throw new Error(`Question ${index + 1} has duplicate options.`);
        }
        if (question.correctIndex < 0 || question.correctIndex >= options.length) {
          throw new Error(`Choose the correct option for question ${index + 1}.`);
        }
        return { prompt, options, correctIndex: question.correctIndex, points: Math.max(1, question.points || 1) };
      });
      setLocalError(null);
      onSubmit({ title: title.trim(), questions: cleaned });
    } catch (err: any) {
      setLocalError(err?.message ?? 'Could not build the quiz.');
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close quiz dialog" onClick={onClose} className="absolute inset-0 bg-brand-900/70" />
      <form
        onSubmit={validateBeforeSubmit}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-800">
              <Trophy size={16} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">Quick quiz</p>
              <h3 className="font-display text-base font-extrabold text-ink">Create a quiz</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <label className="block text-sm font-semibold">
            Quiz title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={140}
              required
              placeholder="e.g. JSS 2 Geometry Warm-up"
              className="mt-1.5 min-h-11 w-full rounded border border-line px-3 text-sm outline-none focus:border-brand-500"
            />
          </label>

          {questions.map((question, qIndex) => (
            <div key={qIndex} className="rounded-xl border border-line bg-cream/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wide text-brand-700">Question {qIndex + 1}</p>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIndex))}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 hover:underline"
                  >
                    <Trash2 size={12} aria-hidden="true" /> Remove question
                  </button>
                )}
              </div>
              <input
                value={question.prompt}
                onChange={(event) => updateQuestion(qIndex, { prompt: event.target.value })}
                maxLength={500}
                placeholder="Type the question…"
                className="mt-2 min-h-10 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
              />
              <div className="mt-2 space-y-1.5">
                {question.options.map((option, oIndex) => (
                  <div key={oIndex} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${qIndex}`}
                      checked={question.correctIndex === oIndex}
                      onChange={() => updateQuestion(qIndex, { correctIndex: oIndex })}
                      aria-label={`Mark option ${oIndex + 1} as correct`}
                      className="h-4 w-4 shrink-0 accent-brand-700"
                    />
                    <input
                      value={option}
                      onChange={(event) =>
                        updateQuestion(qIndex, {
                          options: question.options.map((value, i) => (i === oIndex ? event.target.value : value)),
                        })
                      }
                      maxLength={200}
                      placeholder={`Option ${oIndex + 1}${question.correctIndex === oIndex ? ' (correct)' : ''}`}
                      className="min-h-9 flex-1 rounded border border-line bg-white px-2.5 text-sm outline-none focus:border-brand-500"
                    />
                    {question.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextOptions = question.options.filter((_, i) => i !== oIndex);
                          const nextCorrect =
                            question.correctIndex === oIndex
                              ? 0
                              : question.correctIndex > oIndex
                                ? question.correctIndex - 1
                                : question.correctIndex;
                          updateQuestion(qIndex, { options: nextOptions, correctIndex: nextCorrect });
                        }}
                        aria-label={`Remove option ${oIndex + 1}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line bg-white text-rose-600 hover:border-rose-300"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {question.options.length < 6 ? (
                  <button
                    type="button"
                    onClick={() => updateQuestion(qIndex, { options: [...question.options, ''] })}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline"
                  >
                    <Plus size={12} aria-hidden="true" /> Add option
                  </button>
                ) : (
                  <span />
                )}
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                  Points
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={question.points}
                    onChange={(event) => updateQuestion(qIndex, { points: Number(event.target.value) || 1 })}
                    className="h-8 w-16 rounded border border-line bg-white px-2 text-xs text-ink outline-none focus:border-brand-500"
                  />
                </label>
              </div>
              <p className="mt-1 text-[10px] text-muted">Select the radio button beside the correct option.</p>
            </div>
          ))}

          {questions.length < 5 && (
            <button
              type="button"
              onClick={() => setQuestions((prev) => [...prev, blankQuestion()])}
              className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-2 text-xs font-bold text-brand-800 hover:border-brand-500"
            >
              <Plus size={13} aria-hidden="true" /> Add question
            </button>
          )}
          {(localError || error) && (
            <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {localError || error}
            </p>
          )}
        </div>
        <footer className="flex justify-end gap-2 border-t border-line px-4 py-3">
          <button type="button" onClick={onClose} className="min-h-10 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-10 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? 'Posting…' : 'Post quiz'}
          </button>
        </footer>
      </form>
    </div>
  );
}
