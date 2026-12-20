import { useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Pencil,
  Play,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AiChatMessage } from '@/lib/aiChat';
import { CHAT_FILE_BADGES, chatFileKind } from '@/lib/aiFiles';
import { AgentSteps } from './AgentSteps';
import { SubagentTasks } from './SubagentTasks';
import { artifactHref, artifactsFromSteps, generatedMediaFromSteps } from './toolMeta';

const markdownComponents: Components = {
  p: ({ children }) => <p className="mb-2 leading-6 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 ml-5 list-disc space-y-1">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 ml-5 list-decimal space-y-1">{children}</ol>,
  li: ({ children }) => <li className="leading-6">{children}</li>,
  h1: ({ children }) => <h1 className="mb-2 mt-3 font-display text-lg font-extrabold">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-2 mt-3 font-display text-base font-extrabold">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-1.5 mt-3 text-sm font-extrabold">{children}</h3>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline underline-offset-2">
      {children}
    </a>
  ),
  code: ({ className, children }) => {
    const block = Boolean(className);
    return block ? (
      <code className="font-mono text-[12px]">{children}</code>
    ) : (
      <code className="rounded bg-brand-50 px-1 py-0.5 font-mono text-[12px] text-brand-900">{children}</code>
    );
  },
  pre: ({ children }) => (
    <pre className="scroll-db my-2 overflow-auto rounded bg-brand-900 p-3 text-[12px] leading-5 text-white/90">{children}</pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-lime-accent bg-brand-50 px-3 py-2 text-sm text-brand-800">{children}</blockquote>
  ),
  table: ({ children }) => (
    <div className="scroll-db my-2 overflow-x-auto">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-line bg-brand-50 px-2 py-1 text-left font-bold">{children}</th>,
  td: ({ children }) => <td className="border border-line px-2 py-1">{children}</td>,
  hr: () => <hr className="my-3 border-line" />,
};

const timeOf = (iso: string) => {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

const tokenSummary = (usage: unknown) => {
  if (!usage || typeof usage !== 'object') return '';
  const record = usage as Record<string, number | undefined>;
  const total = record.totalTokens ?? record.total;
  if (!total) return '';
  return `${total.toLocaleString()} tokens`;
};

export const ChatMessage = ({
  message,
  isLastAssistant,
  onRegenerate,
  busy,
  onEdit,
  onFork,
  onDelete,
  onImplement,
  onUpdatePlan,
}: {
  message: AiChatMessage;
  isLastAssistant?: boolean;
  onRegenerate?: () => void;
  busy?: boolean;
  onEdit?: (message: AiChatMessage) => void;
  onFork?: (message: AiChatMessage) => void;
  onDelete?: (message: AiChatMessage) => void;
  onImplement?: (message: AiChatMessage) => void;
  onUpdatePlan?: (messageId: string, content: string) => Promise<void> | void;
}) => {
  const [copied, setCopied] = useState(false);
  const [editingPlan, setEditingPlan] = useState(false);
  const [planDraft, setPlanDraft] = useState('');
  const steps = message.parts?.steps ?? [];
  const artifacts = artifactsFromSteps(steps);
  const media = generatedMediaFromSteps(steps);
  const streaming = message.status === 'streaming';
  const isPlan = message.role === 'assistant' && message.parts?.mode === 'plan';
  const implemented = message.parts?.planStatus === 'implemented';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };

  const beginEditPlan = () => {
    setPlanDraft(message.content);
    setEditingPlan(true);
  };

  const savePlan = async () => {
    if (!planDraft.trim()) return;
    await onUpdatePlan?.(message.id, planDraft);
    setEditingPlan(false);
  };

  if (message.role === 'user') {
    return (
      <div className="flex flex-col items-end gap-1">
        {message.parts?.attachments?.length ? (
          <div className="flex max-w-[88%] flex-wrap justify-end gap-2">
            {message.parts.attachments.map((attachment) => {
              const kind = chatFileKind(attachment);
              if (kind === 'image') {
                return (
                  <a
                    key={attachment.id}
                    href={attachment.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative block overflow-hidden rounded border border-line bg-white shadow-sm"
                    title={attachment.name ?? 'Open image'}
                  >
                    <img
                      src={attachment.url}
                      alt={attachment.name ?? 'Attached image'}
                      className="h-24 w-24 object-cover transition-transform group-hover:scale-105 sm:h-28 sm:w-28"
                    />
                  </a>
                );
              }
              const badge = CHAT_FILE_BADGES[kind] ?? 'FILE';
              return (
                <a
                  key={attachment.id}
                  href={attachment.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex max-w-[250px] items-center gap-2 rounded border border-line bg-white px-3 py-2 text-xs font-bold text-brand-800 shadow-sm hover:border-brand-400 hover:bg-brand-50"
                  title={attachment.name ?? `Open ${badge}`}
                >
                  <FileText size={16} aria-hidden="true" className="shrink-0 text-brand-700" />
                  <span className="min-w-0 text-left">
                    <span className="block truncate">{attachment.name ?? `Document.${kind}`}</span>
                    <span className="block text-[9px] font-semibold uppercase tracking-wide text-muted">
                      {badge}
                      {attachment.pages ? ` · ${attachment.pages} page${attachment.pages === 1 ? '' : 's'}` : ''}
                    </span>
                  </span>
                </a>
              );
            })}
          </div>
        ) : null}
        <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-brand-900 px-4 py-3 text-sm leading-6 text-white shadow-sm">
          {message.content}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1 pr-1 text-[10px] font-semibold text-muted">
          <span>{timeOf(message.createdAt)}</span>
          {message.content ? (
            <button
              type="button"
              onClick={() => void copy()}
              className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-brand-50 hover:text-brand-800"
              aria-label="Copy message"
              title="Copy message"
            >
              {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          ) : null}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(message)}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-50"
              title="Edit this message and resend"
            >
              <Pencil size={11} aria-hidden="true" /> Edit
            </button>
          )}
          {onFork && (
            <button type="button" onClick={() => onFork(message)} disabled={busy} className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-50">
              <GitBranch size={11} aria-hidden="true" /> Fork
            </button>
          )}
          {onDelete && (
            <button type="button" onClick={() => onDelete(message)} disabled={busy} className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50">
              <Trash2 size={11} aria-hidden="true" /> Delete
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
        <Sparkles size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold uppercase tracking-[.12em] text-brand-800">Uncle Tee AI</span>
          <span className="text-[10px] font-semibold text-muted">{timeOf(message.createdAt)}</span>
          {streaming && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" /> live
            </span>
          )}
          {isPlan && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${implemented ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
              {implemented ? 'Plan implemented' : 'Plan only · no changes'}
            </span>
          )}
          {message.status === 'aborted' && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
              stopped
            </span>
          )}
        </div>

        {steps.length > 0 && <AgentSteps steps={steps} running={streaming} />}
        <SubagentTasks tasks={message.parts?.tasks ?? []} notices={message.parts?.notices} />

        {message.parts?.reasoning && (
          <details className="rounded border border-line bg-cream/60 px-3 py-2">
            <summary className="cursor-pointer text-[11px] font-bold uppercase tracking-wide text-muted">Reasoning</summary>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-muted">{message.parts.reasoning}</p>
          </details>
        )}

        {isPlan && editingPlan ? (
          <div className="space-y-2 rounded border border-amber-200 bg-amber-50/40 p-3">
            <textarea
              value={planDraft}
              onChange={(event) => setPlanDraft(event.target.value)}
              rows={12}
              maxLength={12000}
              className="scroll-db w-full rounded border border-line bg-white px-3 py-2 font-mono text-xs leading-5 outline-none focus:border-brand-500"
              aria-label="Edit plan"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void savePlan()} disabled={busy || !planDraft.trim()} className="min-h-9 rounded bg-brand-500 px-3 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50">
                Save plan
              </button>
              <button type="button" onClick={() => setEditingPlan(false)} disabled={busy} className="min-h-9 rounded border border-line px-3 text-xs font-bold text-muted hover:text-ink disabled:opacity-50">
                Cancel
              </button>
            </div>
          </div>
        ) : message.content ? (
          streaming ? (
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink">{message.content}</p>
          ) : (
            <div className={isPlan ? 'rounded border border-amber-200 bg-amber-50/40 px-3 py-2 text-sm leading-6 text-ink' : 'text-sm leading-6 text-ink'}>
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} components={markdownComponents}>
                {message.content}
              </ReactMarkdown>
            </div>
          )
        ) : streaming && !steps.length ? (
          <div className="flex items-center gap-1.5 py-1" aria-label="Assistant is typing">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.3s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.15s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400" />
          </div>
        ) : null}

        {message.error && message.status === 'error' && (
          <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {message.error}
          </p>
        )}

        {media.length > 0 && (
          <div className="space-y-2.5 pt-1">
            {media.map((item) =>
              item.type === 'image' ? (
                <figure key={item.id} className="overflow-hidden rounded border border-line bg-white shadow-sm">
                  <a href={item.url} target="_blank" rel="noreferrer" className="block bg-cream">
                    <img
                      src={item.url}
                      alt={item.title || item.prompt || 'Generated image'}
                      loading="lazy"
                      className="mx-auto max-h-[430px] w-full object-contain"
                    />
                  </a>
                  <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-[11px] text-muted">
                    <span className="min-w-0 truncate font-semibold text-ink">
                      {item.title}
                      {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                    </span>
                    <a
                      href={item.url}
                      download={item.filename || 'generated-image.png'}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 font-bold text-brand-700 hover:underline"
                    >
                      <Download size={12} aria-hidden="true" /> Download image
                    </a>
                  </figcaption>
                </figure>
              ) : (
                <div key={item.id} className="flex flex-wrap items-center gap-3 rounded border border-line bg-white px-3 py-2.5 shadow-sm">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-700">
                    <FileText size={18} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{item.filename || item.title}</span>
                    <span className="text-[11px] text-muted">
                      {(item.format || item.filename?.split('.').pop() || 'file').toUpperCase()}
                      {item.size ? ` · ${Math.max(1, Math.round(item.size / 1024)).toLocaleString()} KB` : ''}
                    </span>
                  </span>
                  <a
                    href={item.url}
                    download={item.filename || undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded border border-line px-3 py-1.5 text-xs font-bold text-brand-800 hover:border-brand-400 hover:bg-brand-50"
                  >
                    <Download size={13} aria-hidden="true" /> Download
                  </a>
                </div>
              ),
            )}
          </div>
        )}

        {artifacts.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {artifacts.map((artifact) => {
              const href = artifactHref(artifact);
              return href ? (
                <Link
                  key={`${artifact.type}:${artifact.id}`}
                  to={href}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-bold text-brand-800 hover:border-brand-400 hover:bg-brand-50"
                >
                  {artifact.label}
                  <ExternalLink size={11} aria-hidden="true" />
                </Link>
              ) : (
                <span key={`${artifact.type}:${artifact.id}`} className="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-bold text-muted">
                  {artifact.label}
                </span>
              );
            })}
          </div>
        )}

        {!streaming && (message.content || steps.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10px] font-semibold text-muted">
            {message.model && <span>{message.model.split('/').slice(-1)[0]}</span>}
            {tokenSummary(message.usage) && <span>· {tokenSummary(message.usage)}</span>}
            {isPlan && !implemented && onImplement && (
              <button
                type="button"
                onClick={() => onImplement(message)}
                disabled={busy}
                className="inline-flex items-center gap-1 rounded bg-brand-500 px-2 py-1 text-[10px] font-bold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                <Play size={11} aria-hidden="true" /> Implement plan
              </button>
            )}
            {isPlan && !implemented && onUpdatePlan && (
              <button
                type="button"
                onClick={beginEditPlan}
                disabled={busy}
                className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 hover:border-brand-400 hover:text-brand-800 disabled:opacity-50"
              >
                <Pencil size={11} aria-hidden="true" /> Edit plan
              </button>
            )}
            {message.content && (
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-brand-50 hover:text-brand-800"
                aria-label="Copy answer"
              >
                {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
            {isLastAssistant && onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                disabled={busy}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-50"
              >
                <RefreshCw size={11} aria-hidden="true" /> Regenerate
              </button>
            )}
            {onFork && (
              <button
                type="button"
                onClick={() => onFork(message)}
                disabled={busy}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-50"
              >
                <GitBranch size={11} aria-hidden="true" /> Fork
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(message)}
                disabled={busy}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
              >
                <Trash2 size={11} aria-hidden="true" /> Delete
              </button>
            )}
            {steps.some((step) => step.toolCalls.length > 0) && (
              <span className="text-muted/70">
                · {steps.reduce((sum, step) => sum + step.toolCalls.length, 0)} action(s)
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
