import { useEffect, useState } from 'react';
import { ClipboardList, Plus, Trash2, X } from 'lucide-react';

export interface PollDraft {
  question: string;
  options: string[];
  allowMultiple: boolean;
  anonymous: boolean;
}

export function ChatPollBuilderDialog({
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
  onSubmit: (draft: PollDraft) => void;
}) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuestion('');
    setOptions(['', '']);
    setAllowMultiple(false);
    setAnonymous(false);
    setLocalError(null);
  }, [open]);

  if (!open) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanQuestion = question.trim();
    const cleanOptions = options.map((option) => option.trim()).filter(Boolean);
    if (!cleanQuestion) return setLocalError('Enter the poll question.');
    if (cleanOptions.length < 2) return setLocalError('Add at least two options.');
    if (new Set(cleanOptions.map((o) => o.toLowerCase())).size !== cleanOptions.length) {
      return setLocalError('Options must be unique.');
    }
    setLocalError(null);
    onSubmit({ question: cleanQuestion, options: cleanOptions, allowMultiple, anonymous });
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close poll dialog" onClick={onClose} className="absolute inset-0 bg-brand-900/70" />
      <form
        onSubmit={submit}
        className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-800">
              <ClipboardList size={16} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">Group poll</p>
              <h3 className="font-display text-base font-extrabold text-ink">Create a poll</h3>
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
            Question
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={300}
              required
              placeholder="e.g. Which day works best for the PTA meeting?"
              className="mt-1.5 min-h-11 w-full rounded border border-line px-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
          <div>
            <p className="text-sm font-semibold">Options</p>
            <div className="mt-2 space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    value={option}
                    onChange={(event) =>
                      setOptions((prev) => prev.map((value, i) => (i === index ? event.target.value : value)))
                    }
                    maxLength={200}
                    placeholder={`Option ${index + 1}`}
                    className="min-h-10 flex-1 rounded border border-line px-3 text-sm outline-none focus:border-brand-500"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setOptions((prev) => prev.filter((_, i) => i !== index))}
                      aria-label={`Remove option ${index + 1}`}
                      className="flex h-10 w-10 items-center justify-center rounded border border-line text-rose-600 hover:border-rose-300"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {options.length < 10 && (
              <button
                type="button"
                onClick={() => setOptions((prev) => [...prev, ''])}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
              >
                <Plus size={13} aria-hidden="true" /> Add option
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-ink">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={allowMultiple}
                onChange={(event) => setAllowMultiple(event.target.checked)}
                className="h-4 w-4 accent-brand-700"
              />
              Allow multiple answers
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(event) => setAnonymous(event.target.checked)}
                className="h-4 w-4 accent-brand-700"
              />
              Anonymous poll
            </label>
          </div>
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
            {busy ? 'Creating…' : 'Post poll'}
          </button>
        </footer>
      </form>
    </div>
  );
}
