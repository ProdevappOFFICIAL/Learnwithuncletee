import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FileDiff,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { elearnApi, elearnStaffStream } from '@/lib/elearnApi';

export interface QuestionAiScope {
  examTypeId: string;
  examTypeName: string;
  examYearId: string;
  examYearLabel: string;
  examSchoolName?: string;
  subjectId: string;
  subjectSlug: string;
  subjectName: string;
  isWaec: boolean;
}

export interface QuestionAiFilters {
  q: string;
  questionFormat: string;
  difficulty: string;
  status: string;
  topicId: string;
  sharedContentId: string;
}

export interface QuestionAiDrawerProps {
  open: boolean;
  onClose: () => void;
  scope: QuestionAiScope;
  filters: QuestionAiFilters;
  filterLabels: string[];
  selectedIds: string[];
  topicOptions: Array<{ id: string; name: string }>;
  sharedOptions: Array<{ id: string; title: string }>;
  onApplied: () => void | Promise<void>;
}

interface AiProposalChange {
  field: string;
  before: any;
  after: any;
}

interface AiProposal {
  id: string;
  kind: 'update' | 'create';
  questionId?: string | null;
  summary: string;
  rationale: string;
  confidence: number;
  patch?: Record<string, any>;
  draft?: Record<string, any>;
  before: Record<string, any> | null;
  after: Record<string, any>;
  changes: AiProposalChange[];
  issues?: string[];
}

interface AiPlan {
  goal: string;
  approach: string;
  needsWrite: boolean;
  steps: string[];
  toolsRequested: string[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  proposals?: AiProposal[];
  issues?: string[];
  plan?: AiPlan | null;
  tools?: string[];
  statusLabel?: string;
  verified?: boolean | null;
  error?: string;
  streaming?: boolean;
}

const FIELD_LABELS: Record<string, string> = {
  question: 'Question text',
  questionFormat: 'Question format',
  options: 'Options',
  answerIndex: 'Correct option',
  answerConfig: 'Answer configuration',
  modelAnswer: 'Model answer',
  explanation: 'Explanation',
  difficulty: 'Difficulty',
  status: 'Status',
  diagramUrl: 'Diagram',
  order: 'Order',
  topicIds: 'Topics',
  sharedContentId: 'Shared material',
};

const FORMAT_LABELS: Record<string, string> = {
  MCQ_SINGLE: 'Multiple choice (one answer)',
  MCQ_MULTIPLE: 'Multiple choice (multiple answers)',
  FILL_BLANK: 'Fill in the gaps',
  THEORY: 'Theory',
  PRACTICAL: 'Practical',
};

const QUICK_PROMPTS = [
  'Check the selected questions for errors and fix the answer keys.',
  'Improve the grammar and clarity of the selected questions without changing their meaning.',
  'Rewrite the explanations so they are clearer and show the reasoning.',
  'Draft new questions for the topic I describe below.',
];

const titleCase = (value: string) =>
  value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatDiffValue = (
  field: string,
  value: any,
  ctx: { topicNames: Map<string, string>; sharedTitles: Map<string, string>; options: string[] },
): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (field === 'options') {
    const list = Array.isArray(value) ? value.map(String) : [];
    return list.length ? list.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join('\n') : '—';
  }
  if (field === 'answerIndex') {
    const index = Number(value);
    if (!Number.isInteger(index) || index < 0) return '—';
    const optionText = ctx.options[index];
    return `${String.fromCharCode(65 + index)}${optionText ? ` · ${optionText}` : ''}`;
  }
  if (field === 'answerConfig') {
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  }
  if (field === 'topicIds') {
    const ids = Array.isArray(value) ? value.map(String) : [];
    if (!ids.length) return 'No topics';
    return ids.map((id) => ctx.topicNames.get(id) ?? id).join(', ');
  }
  if (field === 'sharedContentId') {
    return ctx.sharedTitles.get(String(value)) ?? String(value);
  }
  if (field === 'diagramUrl') {
    const raw = String(value);
    return raw.startsWith('data:') ? 'Embedded image' : raw;
  }
  if (field === 'questionFormat') return FORMAT_LABELS[String(value)] ?? String(value);
  if (field === 'difficulty' || field === 'status') return titleCase(String(value));
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
};

const makeId = () => `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export const QuestionAiDrawer = ({
  open,
  onClose,
  scope,
  filters,
  filterLabels,
  selectedIds,
  topicOptions,
  sharedOptions,
  onApplied,
}: QuestionAiDrawerProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [reviewProposal, setReviewProposal] = useState<AiProposal | null>(null);
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applied, setApplied] = useState<Record<string, string>>({});
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scopeKey = `${scope.examTypeId}|${scope.examYearId}|${scope.subjectId}`;
  const lastScopeKeyRef = useRef(scopeKey);

  const topicNames = useMemo(() => new Map(topicOptions.map((topic) => [topic.id, topic.name])), [topicOptions]);
  const sharedTitles = useMemo(() => new Map(sharedOptions.map((item) => [item.id, item.title])), [sharedOptions]);

  const updateMessage = useCallback((id: string, patch: Partial<ChatMessage> | ((prev: ChatMessage) => Partial<ChatMessage>)) => {
    setMessages((prev) =>
      prev.map((message) => {
        if (message.id !== id) return message;
        const next = typeof patch === 'function' ? patch(message) : patch;
        return { ...message, ...next };
      }),
    );
  }, []);

  const stopStream = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const closeDrawer = useCallback(() => {
    stopStream();
    setStreaming(false);
    setReviewProposal(null);
    setApplyError(null);
    onClose();
  }, [onClose, stopStream]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (reviewProposal) {
          if (!applyBusy) setReviewProposal(null);
        } else {
          closeDrawer();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, reviewProposal, applyBusy, closeDrawer]);

  useEffect(() => {
    if (!open) return;
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, open]);

  const resetConversation = () => {
    if (streaming) return;
    stopStream();
    setMessages([]);
    setApplied({});
    setReviewProposal(null);
    setApplyError(null);
    setInput('');
  };

  // A conversation belongs to one exam type / year / subject scope only.
  useEffect(() => {
    if (lastScopeKeyRef.current === scopeKey) return;
    lastScopeKeyRef.current = scopeKey;
    stopStream();
    setStreaming(false);
    setMessages([]);
    setApplied({});
    setReviewProposal(null);
    setApplyError(null);
    setInput('');
  }, [scopeKey, stopStream]);

  const submit = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    if (!scope.examTypeId || !scope.examYearId || !scope.subjectId) return;

    const history = messages
      .filter((message) => !message.streaming && message.content.trim())
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content.trim() }));

    const userMessage: ChatMessage = { id: makeId(), role: 'user', content: text };
    const assistantId = makeId();
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      proposals: [],
      issues: [],
      tools: [],
      plan: null,
      statusLabel: 'Contacting planner agent…',
      streaming: true,
    };
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput('');
    setStreaming(true);
    setApplyError(null);

    const controller = new AbortController();
    abortRef.current = controller;
    let streamError: string | null = null;

    try {
      await elearnStaffStream(
        '/questions/ai/stream',
        {
          message: text,
          examTypeId: scope.examTypeId,
          examYearId: scope.examYearId,
          subjectId: scope.subjectId,
          filters: {
            q: filters.q || undefined,
            questionFormat: filters.questionFormat || undefined,
            difficulty: filters.difficulty || undefined,
            status: filters.status || undefined,
            topicId: filters.topicId || undefined,
            sharedContentId: filters.sharedContentId || undefined,
          },
          selectedIds,
          history,
        },
        {
          signal: controller.signal,
          onEvent: (event, data) => {
            if (event === 'status') {
              updateMessage(assistantId, { statusLabel: String(data?.label ?? '') });
            } else if (event === 'plan') {
              updateMessage(assistantId, {
                plan: {
                  goal: String(data?.goal ?? ''),
                  approach: String(data?.approach ?? ''),
                  needsWrite: Boolean(data?.needsWrite),
                  steps: Array.isArray(data?.steps) ? data.steps.map(String) : [],
                  toolsRequested: Array.isArray(data?.toolsRequested) ? data.toolsRequested.map(String) : [],
                },
              });
            } else if (event === 'tool') {
              updateMessage(assistantId, (prev) => ({
                tools: [...(prev.tools ?? []), String(data?.summary ?? data?.tool ?? 'Read scoped data')],
              }));
            } else if (event === 'verify') {
              updateMessage(assistantId, (prev) => ({
                verified: Boolean(data?.approved),
                issues: Array.isArray(data?.issues)
                  ? Array.from(new Set([...(prev.issues ?? []), ...data.issues.map(String)]))
                  : prev.issues ?? [],
              }));
            } else if (event === 'message') {
              updateMessage(assistantId, { content: String(data?.content ?? '') });
            } else if (event === 'proposal') {
              const proposal = data as AiProposal;
              if (proposal?.id) {
                updateMessage(assistantId, (prev) => {
                  const existing = prev.proposals ?? [];
                  if (existing.some((item) => item.id === proposal.id)) {
                    return { proposals: existing.map((item) => (item.id === proposal.id ? proposal : item)) };
                  }
                  return { proposals: [...existing, proposal] };
                });
              }
            } else if (event === 'done') {
              updateMessage(assistantId, (prev) => ({
                streaming: false,
                statusLabel: '',
                content: String(data?.message ?? prev.content ?? ''),
                proposals: Array.isArray(data?.proposals) ? (data.proposals as AiProposal[]) : prev.proposals ?? [],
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
      if (err?.name !== 'AbortError') {
        streamError = err?.message ?? 'The AI request failed.';
        updateMessage(assistantId, (prev) => ({
          error: streamError ?? 'The AI request failed.',
          streaming: false,
          statusLabel: '',
          content: prev.content || '',
        }));
      } else {
        updateMessage(assistantId, (prev) => ({
          streaming: false,
          statusLabel: '',
          content: prev.content || 'Request stopped.',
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

  const openReview = (proposal: AiProposal) => {
    setApplyError(null);
    setReviewProposal(proposal);
  };

  const applyProposal = async () => {
    if (!reviewProposal || applyBusy) return;
    const proposal = reviewProposal;
    setApplyBusy(true);
    setApplyError(null);
    try {
      if (proposal.kind === 'update') {
        if (!proposal.questionId || !proposal.patch || Object.keys(proposal.patch).length === 0) {
          throw new Error('This update proposal has no changes to apply.');
        }
        await elearnApi.patch('staff', `/questions/${proposal.questionId}`, proposal.patch);
      } else {
        if (!proposal.draft) throw new Error('This draft proposal has no question content.');
        await elearnApi.post('staff', '/questions', {
          examTypeId: scope.examTypeId,
          examYearId: scope.examYearId,
          subjectId: scope.subjectId,
          ...proposal.draft,
        });
      }
      setApplied((prev) => ({ ...prev, [proposal.id]: new Date().toISOString() }));
      setReviewProposal(null);
      await onApplied();
    } catch (err: any) {
      setApplyError(err?.message ?? 'Could not apply this proposal.');
    } finally {
      setApplyBusy(false);
    }
  };

  if (!open) return null;

  const contextFor = (proposal: AiProposal) => ({
    topicNames,
    sharedTitles,
    options: Array.isArray(proposal.after?.options)
      ? proposal.after.options.map(String)
      : Array.isArray(proposal.before?.options)
        ? proposal.before.options.map(String)
        : [],
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Ask AI about these questions">
      <button
        type="button"
        aria-label="Close Ask AI drawer"
        onClick={closeDrawer}
        className="absolute inset-0 bg-brand-950/50 backdrop-blur-[1px]"
      />
      <section className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded bg-brand-900 text-lime-accent">
                <Bot size={16} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-extrabold text-ink">Ask AI</h2>
                <p className="text-[10px] font-semibold text-muted">
                  Scoped assistant — proposals need your confirmation before anything changes.
                </p>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800">{scope.examTypeName || 'Exam type'}</span>
              {scope.examSchoolName && (
                <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800">{scope.examSchoolName}</span>
              )}
              <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800">{scope.examYearLabel || 'Exam year'}</span>
              <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800">{scope.subjectName || 'Subject'}</span>
              {filterLabels.map((label) => (
                <span key={label} className="rounded border border-line bg-cream px-2 py-0.5 text-[10px] font-bold text-muted">
                  {label}
                </span>
              ))}
              {selectedIds.length > 0 && (
                <span className="rounded border border-brand-200 bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800">
                  {selectedIds.length} selected
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={resetConversation}
                disabled={streaming}
                className="min-h-8 rounded border border-line px-2.5 text-[10px] font-extrabold text-muted hover:border-brand-400 hover:text-ink disabled:opacity-40"
              >
                New chat
              </button>
            )}
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close Ask AI"
              className="flex h-9 w-9 items-center justify-center rounded border border-line text-muted hover:border-brand-400 hover:text-ink"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {messages.length === 0 && (
            <div className="rounded border border-dashed border-line bg-cream/50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                <Sparkles size={14} className="text-brand-700" aria-hidden="true" /> What can the assistant do?
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted">
                <li>• Review, fix or rewrite questions in this subject, year and exam type.</li>
                <li>• Check answer keys and improve explanations.</li>
                <li>• Draft new questions (always created as drafts for your review).</li>
                <li>• Current filters and selected questions are shared automatically.</li>
              </ul>
              <p className="mt-2 text-[10px] font-semibold text-amber-800">
                Nothing is saved automatically. Every change is shown as a before/after proposal you must apply.
              </p>
            </div>
          )}

          {messages.map((message) => {
            if (message.role === 'user') {
              return (
                <div key={message.id} className="flex justify-end">
                  <div className="max-w-[85%] whitespace-pre-wrap rounded bg-brand-900 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-white">
                    {message.content}
                  </div>
                </div>
              );
            }

            return (
              <div key={message.id} className="space-y-2.5">
                <div className="rounded border border-line bg-cream/40 p-3.5">
                  {(message.streaming || message.statusLabel) && (
                    <p className="flex items-center gap-1.5 text-[11px] font-bold text-brand-800" role="status">
                      <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                      {message.statusLabel || 'Working…'}
                    </p>
                  )}
                  {message.plan && (
                    <div className="rounded border border-line bg-white p-2.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Planner</p>
                      <p className="mt-1 text-xs font-bold text-ink">{message.plan.goal}</p>
                      {message.plan.approach && <p className="mt-1 text-[11px] leading-relaxed text-muted">{message.plan.approach}</p>}
                      {message.plan.steps.length > 0 && (
                        <ol className="mt-1.5 list-decimal space-y-0.5 pl-4 text-[11px] leading-relaxed text-muted">
                          {message.plan.steps.map((step, index) => (
                            <li key={index}>{step}</li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )}
                  {(message.tools?.length ?? 0) > 0 && (
                    <ul className="mt-2 space-y-1">
                      {message.tools?.map((tool, index) => (
                        <li key={index} className="flex items-start gap-1.5 text-[11px] font-semibold text-muted">
                          <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true" /> {tool}
                        </li>
                      ))}
                    </ul>
                  )}
                  {message.content && (
                    <p className={`whitespace-pre-wrap text-xs leading-relaxed text-ink ${message.plan || (message.tools?.length ?? 0) ? 'mt-2.5' : ''}`}>
                      {message.content}
                    </p>
                  )}
                  {message.verified === false && (
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
                      <AlertTriangle size={12} aria-hidden="true" /> Verifier flagged points below — review carefully before applying.
                    </p>
                  )}
                  {message.error && (
                    <p className="mt-2 rounded border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] font-semibold text-rose-700">
                      {message.error}
                    </p>
                  )}
                  {(message.issues?.length ?? 0) > 0 && (
                    <div className="mt-2 rounded border border-amber-200 bg-amber-50 px-2.5 py-2">
                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-amber-900">Notes & issues</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] leading-relaxed text-amber-900">
                        {message.issues?.map((issue, index) => (
                          <li key={index}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {message.streaming && !message.content && !message.plan && (message.tools?.length ?? 0) === 0 && (
                    <p className="text-[11px] text-muted">The assistant is reading your scoped questions…</p>
                  )}
                </div>

                {(message.proposals ?? []).map((proposal) => {
                  const ctx = contextFor(proposal);
                  const appliedAt = applied[proposal.id];
                  const previewChanges = proposal.changes.slice(0, 3);
                  const extraChanges = proposal.changes.length - previewChanges.length;
                  return (
                    <article key={proposal.id} className="rounded border border-line bg-white p-3.5 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                                proposal.kind === 'create' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'
                              }`}
                            >
                              {proposal.kind === 'create' ? 'New draft' : 'Update'}
                            </span>
                            {appliedAt ? (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-emerald-800">
                                <CheckCircle2 size={10} aria-hidden="true" /> Applied
                              </span>
                            ) : null}
                            <span className="text-[10px] font-bold text-muted">
                              Confidence {Math.round((proposal.confidence ?? 0) * 100)}%
                            </span>
                          </div>
                          <h3 className="mt-1 text-xs font-extrabold text-ink">{proposal.summary}</h3>
                          {proposal.rationale && <p className="mt-1 text-[11px] leading-relaxed text-muted">{proposal.rationale}</p>}
                        </div>
                      </div>

                      <div className="mt-2.5 space-y-1.5">
                        {previewChanges.map((change) => {
                          const { topicNames: topicsMap, sharedTitles: sharedMap, options } = ctx;
                          const optionList =
                            change.field === 'answerIndex' || change.field === 'options'
                              ? Array.isArray(proposal.after?.options)
                                ? proposal.after.options.map(String)
                                : Array.isArray(proposal.before?.options)
                                  ? proposal.before.options.map(String)
                                  : []
                              : options;
                          return (
                            <div key={change.field} className="rounded border border-line/80">
                              <p className="border-b border-line/70 bg-cream/50 px-2 py-1 text-[10px] font-extrabold text-ink">
                                {FIELD_LABELS[change.field] ?? change.field}
                              </p>
                              <div className="grid gap-px bg-line/60 sm:grid-cols-2">
                                <div className="bg-rose-50/60 px-2 py-1.5">
                                  <span className="block text-[9px] font-extrabold uppercase tracking-wide text-rose-700">Before</span>
                                  <span className="mt-0.5 line-clamp-3 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-ink/80">
                                    {formatDiffValue(change.field, change.before, { topicNames: topicsMap, sharedTitles: sharedMap, options: optionList })}
                                  </span>
                                </div>
                                <div className="bg-emerald-50/60 px-2 py-1.5">
                                  <span className="block text-[9px] font-extrabold uppercase tracking-wide text-emerald-700">After</span>
                                  <span className="mt-0.5 line-clamp-3 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-ink">
                                    {formatDiffValue(change.field, change.after, { topicNames: topicsMap, sharedTitles: sharedMap, options: optionList })}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {extraChanges > 0 && (
                          <p className="text-[10px] font-semibold text-muted">+{extraChanges} more field{extraChanges === 1 ? '' : 's'} in the full diff.</p>
                        )}
                        {proposal.changes.length === 0 && (
                          <p className="text-[11px] font-semibold text-muted">No field changes detected.</p>
                        )}
                      </div>

                      {(proposal.issues?.length ?? 0) > 0 && (
                        <ul className="mt-2 list-disc space-y-0.5 rounded border border-amber-200 bg-amber-50 px-4 py-1.5 text-[10px] leading-relaxed text-amber-900">
                          {proposal.issues?.map((issue, index) => (
                            <li key={index}>{issue}</li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-2.5">
                        <button
                          type="button"
                          onClick={() => openReview(proposal)}
                          className="inline-flex min-h-8 items-center gap-1.5 rounded border border-line bg-white px-2.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
                        >
                          <FileDiff size={12} aria-hidden="true" /> View full diff
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(appliedAt) || message.streaming}
                          onClick={() => openReview(proposal)}
                          className="inline-flex min-h-8 items-center gap-1.5 rounded bg-brand-900 px-3 text-[11px] font-extrabold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {appliedAt ? 'Applied' : proposal.kind === 'create' ? 'Review & add draft' : 'Review & apply'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })}
        </div>

        <footer className="border-t border-line bg-white px-4 py-3.5 sm:px-5">
          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setInput(prompt);
                  inputRef.current?.focus();
                }}
                disabled={streaming}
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
            <label htmlFor="question-ai-input" className="sr-only">
              Ask AI about the current questions
            </label>
            <textarea
              id="question-ai-input"
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value.slice(0, 6000))}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void submit();
                }
              }}
              rows={3}
              placeholder="Ask AI to fix, improve, check or draft questions in this scope…"
              className="w-full resize-none rounded border border-line bg-white px-3 py-2 text-xs leading-relaxed text-ink outline-none focus:border-brand-500"
              disabled={streaming}
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-muted">
                Enter to send · Shift+Enter for a new line
              </span>
              <button
                type="submit"
                disabled={streaming || !input.trim()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded bg-brand-900 px-3.5 text-xs font-extrabold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {streaming ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <Send size={13} aria-hidden="true" />}
                {streaming ? 'Working…' : 'Ask AI'}
              </button>
            </div>
          </form>
        </footer>
      </section>

      {reviewProposal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Review proposed change">
          <button
            type="button"
            aria-label="Close review"
            onClick={() => {
              if (!applyBusy) setReviewProposal(null);
            }}
            className="absolute inset-0 bg-brand-950/60"
          />
          <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded border border-line bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
              <div>
                <h2 className="font-display text-base font-extrabold text-ink">
                  {reviewProposal.kind === 'create' ? 'Review new draft question' : 'Review proposed update'}
                </h2>
                <p className="mt-0.5 text-[11px] font-semibold text-muted">{reviewProposal.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!applyBusy) setReviewProposal(null);
                }}
                disabled={applyBusy}
                aria-label="Close review"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-line text-muted hover:border-brand-400 hover:text-ink disabled:opacity-40"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
              {reviewProposal.rationale && (
                <p className="rounded border border-line bg-cream/50 px-3 py-2 text-xs leading-relaxed text-muted">
                  <span className="font-extrabold text-ink">Why:</span> {reviewProposal.rationale}
                </p>
              )}
              {(reviewProposal.issues?.length ?? 0) > 0 && (
                <ul className="list-disc space-y-1 rounded border border-amber-200 bg-amber-50 px-5 py-2 text-[11px] leading-relaxed text-amber-900">
                  {reviewProposal.issues?.map((issue, index) => (
                    <li key={index}>{issue}</li>
                  ))}
                </ul>
              )}

              {reviewProposal.changes.map((change) => {
                const ctx = contextFor(reviewProposal);
                const optionList =
                  change.field === 'answerIndex' || change.field === 'options'
                    ? Array.isArray(reviewProposal.after?.options)
                      ? reviewProposal.after.options.map(String)
                      : Array.isArray(reviewProposal.before?.options)
                        ? reviewProposal.before.options.map(String)
                        : []
                    : ctx.options;
                const beforeText = formatDiffValue(change.field, change.before, { ...ctx, options: optionList });
                const afterText = formatDiffValue(change.field, change.after, { ...ctx, options: optionList });
                return (
                  <section key={change.field} className="overflow-hidden rounded border border-line">
                    <h3 className="border-b border-line bg-cream/60 px-3 py-1.5 text-[11px] font-extrabold text-ink">
                      {FIELD_LABELS[change.field] ?? change.field}
                    </h3>
                    <div className="grid gap-px bg-line/60 lg:grid-cols-2">
                      <div className="bg-rose-50/60 px-3 py-2.5">
                        <span className="block text-[10px] font-extrabold uppercase tracking-wide text-rose-700">
                          {reviewProposal.kind === 'create' ? 'Before (new question)' : 'Before (current)'}
                        </span>
                        <pre className="mt-1 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-ink/80">
                          {reviewProposal.kind === 'create' ? '—' : beforeText}
                        </pre>
                      </div>
                      <div className="bg-emerald-50/60 px-3 py-2.5">
                        <span className="block text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">
                          {reviewProposal.kind === 'create' ? 'After (new draft)' : 'After (proposed)'}
                        </span>
                        <pre className="mt-1 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-ink">
                          {afterText}
                        </pre>
                      </div>
                    </div>
                  </section>
                );
              })}
              {reviewProposal.changes.length === 0 && (
                <p className="rounded border border-dashed border-line px-4 py-6 text-center text-xs text-muted">
                  This proposal has no field differences to show.
                </p>
              )}
            </div>

            <footer className="border-t border-line bg-cream/30 px-4 py-3 sm:px-5">
              {applyError && (
                <p className="mb-2 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                  {applyError}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-semibold text-muted">
                  Nothing changes until you confirm. Saves go through the normal validated question endpoints.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewProposal(null)}
                    disabled={applyBusy}
                    className="min-h-9 rounded border border-line bg-white px-3 text-xs font-extrabold text-ink hover:border-brand-400 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void applyProposal()}
                    disabled={applyBusy || reviewProposal.changes.length === 0}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded bg-brand-900 px-3.5 text-xs font-extrabold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {applyBusy ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
                    {applyBusy
                      ? 'Saving…'
                      : reviewProposal.kind === 'create'
                        ? 'Add draft question'
                        : 'Apply update'}
                  </button>
                </div>
              </div>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
