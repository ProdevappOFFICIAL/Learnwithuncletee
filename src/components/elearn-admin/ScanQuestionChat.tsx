import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { elearnStaffStream } from '@/lib/elearnApi';

export interface ScanDraftLike {
  id: string;
  pageIndex: number;
  position: number;
  sourceQuestionNumber: number;
  stage: string;
  version: number;
  importedQuestionId?: string | null;
  data: any;
}

export interface ScanChatChange {
  field: string;
  before: any;
  after: any;
}

export interface ScanChatProposal {
  id: string;
  draftId: string;
  draftVersion: number;
  questionNumber: string;
  summary: string;
  rationale: string;
  confidence: number;
  patch: Record<string, any>;
  before: Record<string, any>;
  after: Record<string, any>;
  changes: ScanChatChange[];
  issues: string[];
  needsReview?: boolean;
}

interface ScanChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  proposals?: ScanChatProposal[];
  issues?: string[];
  statusLabel?: string;
  error?: string;
  streaming?: boolean;
}

interface ScanQuestionChatProps {
  jobId: string;
  drafts: ScanDraftLike[];
  taggedIds: Set<string>;
  onToggleTag: (draftId: string) => void;
  onClearTags: () => void;
  onApplyProposal: (proposal: ScanChatProposal) => Promise<void>;
}

const FIELD_LABELS: Record<string, string> = {
  question: 'Question text',
  questionFormat: 'Format',
  options: 'Options',
  answerIndex: 'Correct option',
  answerConfig: 'Answer configuration',
  modelAnswer: 'Model answer',
  explanation: 'Explanation',
  difficulty: 'Difficulty',
  topicSuggestions: 'Topic suggestions',
  needsReview: 'Needs review',
  reviewNotes: 'Review notes',
};

const FORMAT_LABELS: Record<string, string> = {
  MCQ_SINGLE: 'Multiple choice (one answer)',
  MCQ_MULTIPLE: 'Multiple choice (multiple answers)',
  FILL_BLANK: 'Fill in the gaps',
  THEORY: 'Theory',
  PRACTICAL: 'Practical',
};

const QUICK_PROMPTS = [
  'The answer key looks wrong — re-check from the page.',
  'Re-solve this question from the page image and fix any errors.',
  'Fix the transcription of the question and options.',
  'The explanation is unclear — rewrite it.',
  'The question format is wrong; fix it.',
  'Check this question against the shared material.',
];

const makeId = () => `scanmsg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const formatValue = (field: string, value: any, options: string[] = []): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (field === 'options') {
    const list = Array.isArray(value) ? value.map(String) : [];
    return list.length ? list.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join('\n') : '—';
  }
  if (field === 'answerIndex') {
    const index = Number(value);
    if (!Number.isInteger(index) || index < 0) return '—';
    return `${String.fromCharCode(65 + index)}${options[index] ? ` · ${options[index]}` : ''}`;
  }
  if (field === 'answerConfig' || field === 'topicSuggestions' || field === 'reviewNotes') {
    if (Array.isArray(value)) return value.length ? value.map(String).join('\n') : '—';
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  }
  if (field === 'questionFormat') return FORMAT_LABELS[String(value)] ?? String(value);
  if (field === 'needsReview') return value ? 'Yes' : 'No';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
};

const draftNumber = (draft: ScanDraftLike, index: number) =>
  String(draft.data?.questionNumber ?? draft.sourceQuestionNumber ?? draft.position + 1 ?? index + 1);

export const ScanQuestionChat = ({
  jobId,
  drafts,
  taggedIds,
  onToggleTag,
  onClearTags,
  onApplyProposal,
}: ScanQuestionChatProps) => {
  const [messages, setMessages] = useState<ScanChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [applied, setApplied] = useState<Record<string, boolean>>({});
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [applyErrors, setApplyErrors] = useState<Record<string, string>>({});
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const updateMessage = useCallback(
    (id: string, patch: Partial<ScanChatMessage> | ((prev: ScanChatMessage) => Partial<ScanChatMessage>)) => {
      setMessages((prev) =>
        prev.map((message) => {
          if (message.id !== id) return message;
          const next = typeof patch === 'function' ? patch(message) : patch;
          return { ...message, ...next };
        }),
      );
    },
    [],
  );

  const stopStream = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!streaming) return;
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, streaming]);

  useEffect(() => () => stopStream(), [stopStream]);

  const taggedDrafts = drafts.filter((draft) => taggedIds.has(draft.id));

  const resetChat = () => {
    if (streaming) return;
    stopStream();
    setMessages([]);
    setApplied({});
    setApplyErrors({});
    setInput('');
    onClearTags();
  };

  const submit = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    const history = messages
      .filter((message) => !message.streaming && message.content.trim())
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content.trim() }));
    const userMessage: ScanChatMessage = { id: makeId(), role: 'user', content: text };
    const assistantId = makeId();
    const assistantMessage: ScanChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      proposals: [],
      issues: [],
      statusLabel: 'Reading tagged question…',
      streaming: true,
    };
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput('');
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;
    let streamError: string | null = null;

    try {
      await elearnStaffStream(
        `/question-scans/${jobId}/chat/stream`,
        {
          message: text,
          draftIds: [...taggedIds],
          history,
        },
        {
          signal: controller.signal,
          onEvent: (event, data) => {
            if (event === 'status') {
              updateMessage(assistantId, { statusLabel: String(data?.label ?? '') });
            } else if (event === 'proposal') {
              const proposal = data as ScanChatProposal;
              if (proposal?.id) {
                updateMessage(assistantId, (prev) => {
                  const list = prev.proposals ?? [];
                  if (list.some((item) => item.id === proposal.id)) {
                    return { proposals: list.map((item) => (item.id === proposal.id ? proposal : item)) };
                  }
                  return { proposals: [...list, proposal] };
                });
              }
            } else if (event === 'message') {
              updateMessage(assistantId, { content: String(data?.content ?? '') });
            } else if (event === 'done') {
              updateMessage(assistantId, (prev) => ({
                streaming: false,
                statusLabel: '',
                content: String(data?.message ?? prev.content ?? ''),
                proposals: Array.isArray(data?.proposals) ? (data.proposals as ScanChatProposal[]) : prev.proposals ?? [],
                issues: Array.isArray(data?.issues)
                  ? Array.from(new Set([...(prev.issues ?? []), ...data.issues.map(String)]))
                  : prev.issues ?? [],
              }));
            } else if (event === 'error') {
              streamError = String(data?.message ?? 'The AI request failed.');
              updateMessage(assistantId, { error: streamError, streaming: false, statusLabel: '' });
            }
          },
        },
      );
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        updateMessage(assistantId, (prev) => ({
          streaming: false,
          statusLabel: '',
          content: prev.content || 'Request stopped.',
        }));
      } else {
        streamError = err?.message ?? 'The AI request failed.';
        updateMessage(assistantId, (prev) => ({
          error: streamError ?? 'The AI request failed.',
          streaming: false,
          statusLabel: '',
          content: prev.content || '',
        }));
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreaming(false);
      updateMessage(assistantId, (prev) =>
        prev.streaming
          ? {
              streaming: false,
              statusLabel: '',
              ...(streamError && !prev.error ? { error: streamError } : {}),
            }
          : {},
      );
    }
  };

  const applyProposal = async (proposal: ScanChatProposal) => {
    if (applyingId) return;
    setApplyingId(proposal.id);
    setApplyErrors((prev) => {
      const next = { ...prev };
      delete next[proposal.id];
      return next;
    });
    try {
      await onApplyProposal(proposal);
      setApplied((prev) => ({ ...prev, [proposal.id]: true }));
    } catch (err: any) {
      setApplyErrors((prev) => ({
        ...prev,
        [proposal.id]: err?.message ?? 'Could not apply this fix.',
      }));
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <section className="flex flex-col overflow-hidden rounded border border-line bg-white xl:sticky xl:top-4">
      <header className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-brand-900 text-lime-accent">
              <Wrench size={14} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-sm font-extrabold text-ink">Fix with AI</h2>
              <p className="text-[10px] font-semibold text-muted">Tag a streamed question, then tell AI what to fix.</p>
            </div>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={resetChat}
            disabled={streaming}
            className="min-h-8 shrink-0 rounded border border-line px-2 text-[10px] font-extrabold text-muted hover:border-brand-400 hover:text-ink disabled:opacity-40"
          >
            Clear
          </button>
        )}
      </header>

      <div ref={scrollRef} className="max-h-[430px] min-h-[120px] flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
        {messages.length === 0 && (
          <div className="rounded border border-dashed border-line bg-cream/40 p-3 text-[11px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-extrabold text-ink">
              <Sparkles size={13} className="text-brand-700" aria-hidden="true" /> How it works
            </p>
            <p className="mt-1">
              Click <span className="font-bold text-ink">Tag for AI fix</span> on a ready question card. Tag one or more questions, describe the problem, and AI will check the scanned page and propose a fix. Nothing changes on the draft until you click Apply.
            </p>
          </div>
        )}
        {messages.map((message) => {
          if (message.role === 'user') {
            return (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[88%] whitespace-pre-wrap rounded bg-brand-900 px-3 py-2 text-[11px] font-semibold leading-relaxed text-white">
                  {message.content}
                </div>
              </div>
            );
          }
          return (
            <div key={message.id} className="space-y-2">
              <div className="rounded border border-line bg-cream/40 p-2.5">
                {(message.streaming || message.statusLabel) && (
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-brand-800" role="status">
                    <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                    {message.statusLabel || 'Working…'}
                  </p>
                )}
                {message.content && (
                  <p className={`whitespace-pre-wrap text-[11px] leading-relaxed text-ink ${message.statusLabel ? 'mt-1.5' : ''}`}>
                    {message.content}
                  </p>
                )}
                {message.error && (
                  <p className="mt-1.5 rounded border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] font-semibold text-rose-700">
                    {message.error}
                  </p>
                )}
                {(message.issues?.length ?? 0) > 0 && (
                  <ul className="mt-1.5 list-disc space-y-0.5 rounded border border-amber-200 bg-amber-50 px-4 py-1.5 text-[10px] leading-relaxed text-amber-900">
                    {message.issues?.map((issue, index) => (
                      <li key={index}>{issue}</li>
                    ))}
                  </ul>
                )}
              </div>

              {(message.proposals ?? []).map((proposal) => {
                const isApplied = Boolean(applied[proposal.id]);
                const isApplying = applyingId === proposal.id;
                const optionList = Array.isArray(proposal.after?.options)
                  ? proposal.after.options.map(String)
                  : Array.isArray(proposal.before?.options)
                    ? proposal.before.options.map(String)
                    : [];
                return (
                  <article key={proposal.id} className="rounded border border-line bg-white p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-brand-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        Q{proposal.questionNumber}
                      </span>
                      <span className="rounded bg-sky-100 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-sky-800">
                        Proposed fix
                      </span>
                      {isApplied && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-emerald-800">
                          <CheckCircle2 size={10} aria-hidden="true" /> Applied
                        </span>
                      )}
                      <span className="ml-auto text-[10px] font-bold text-muted">
                        {Math.round((proposal.confidence ?? 0) * 100)}%
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-xs font-extrabold text-ink">{proposal.summary}</h3>
                    {proposal.rationale && <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{proposal.rationale}</p>}

                    <div className="mt-2 space-y-1.5">
                      {proposal.changes.slice(0, 4).map((change) => (
                        <div key={change.field} className="overflow-hidden rounded border border-line/80">
                          <p className="border-b border-line/70 bg-cream/60 px-2 py-0.5 text-[9px] font-extrabold text-ink">
                            {FIELD_LABELS[change.field] ?? change.field}
                          </p>
                          <div className="grid gap-px bg-line/60 sm:grid-cols-2">
                            <div className="bg-rose-50/60 px-2 py-1.5">
                              <span className="block text-[8px] font-extrabold uppercase tracking-wide text-rose-700">Before</span>
                              <span className="mt-0.5 line-clamp-3 whitespace-pre-wrap break-words text-[10px] leading-relaxed text-ink/80">
                                {formatValue(change.field, change.before, optionList)}
                              </span>
                            </div>
                            <div className="bg-emerald-50/60 px-2 py-1.5">
                              <span className="block text-[8px] font-extrabold uppercase tracking-wide text-emerald-700">After</span>
                              <span className="mt-0.5 line-clamp-3 whitespace-pre-wrap break-words text-[10px] leading-relaxed text-ink">
                                {formatValue(change.field, change.after, optionList)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {proposal.changes.length > 4 && (
                        <p className="text-[10px] font-semibold text-muted">+{proposal.changes.length - 4} more changed field(s)</p>
                      )}
                    </div>

                    {(proposal.issues?.length ?? 0) > 0 && (
                      <ul className="mt-2 list-disc space-y-0.5 rounded border border-amber-200 bg-amber-50 px-4 py-1.5 text-[10px] leading-relaxed text-amber-900">
                        {proposal.issues.map((issue, index) => (
                          <li key={index}>{issue}</li>
                        ))}
                      </ul>
                    )}
                    {applyErrors[proposal.id] && (
                      <p className="mt-2 flex items-start gap-1.5 rounded border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10px] font-semibold text-rose-700">
                        <AlertTriangle size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                        {applyErrors[proposal.id]}
                      </p>
                    )}
                    <div className="mt-2.5 flex justify-end border-t border-line pt-2">
                      <button
                        type="button"
                        disabled={isApplied || isApplying || streaming}
                        onClick={() => void applyProposal(proposal)}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded bg-brand-900 px-3 text-[11px] font-extrabold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isApplying ? <Loader2 size={12} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={12} aria-hidden="true" />}
                        {isApplied ? 'Applied to draft' : isApplying ? 'Applying…' : 'Apply fix to draft'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          );
        })}
      </div>

      <footer className="border-t border-line bg-white px-3.5 py-3">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {taggedDrafts.length === 0 ? (
            <p className="text-[10px] font-semibold text-muted">No questions tagged yet — use “Tag for AI fix” on a ready draft.</p>
          ) : (
            <>
              {taggedDrafts.map((draft, index) => (
                <span
                  key={draft.id}
                  className="inline-flex max-w-full items-center gap-1 rounded border border-brand-300 bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800"
                >
                  <span className="shrink-0">Q{draftNumber(draft, index)}</span>
                  <button
                    type="button"
                    onClick={() => onToggleTag(draft.id)}
                    aria-label={`Remove tag for question ${draftNumber(draft, index)}`}
                    className="text-brand-700 hover:text-rose-700"
                  >
                    <X size={10} aria-hidden="true" />
                  </button>
                </span>
              ))}
              {taggedDrafts.length > 0 && (
                <button type="button" onClick={onClearTags} className="text-[10px] font-bold text-muted underline hover:text-ink">
                  Clear tags
                </button>
              )}
            </>
          )}
        </div>
        <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={streaming}
              onClick={() => {
                setInput(prompt);
                inputRef.current?.focus();
              }}
              className="shrink-0 rounded-full border border-line bg-cream/60 px-2.5 py-1 text-[10px] font-bold text-brand-800 hover:border-brand-400 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label htmlFor="scan-question-chat-input" className="sr-only">
            Tell AI what to fix in the tagged question
          </label>
          <textarea
            id="scan-question-chat-input"
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value.slice(0, 6000))}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            rows={2}
            disabled={streaming}
            placeholder="e.g. Option B is correct, not C — fix the answer key and explanation…"
            className="w-full resize-none rounded border border-line bg-white px-3 py-2 text-xs leading-relaxed text-ink outline-none focus:border-brand-500 disabled:bg-cream/50"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-muted">Enter to send · Shift+Enter new line</span>
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded bg-brand-900 px-3 text-xs font-extrabold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {streaming ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <Send size={13} aria-hidden="true" />}
              {streaming ? 'Checking…' : 'Ask to fix'}
            </button>
          </div>
        </form>
      </footer>
    </section>
  );
};
