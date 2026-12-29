import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Bot, Check, CheckCircle2, Circle, Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { highlightReactChildren } from './richText';

interface AiMeta {
  kind?: string;
  title?: string;
  subtitle?: string;
  stats?: Array<{ label: string; value: string }>;
  progress?: Array<{
    label: string;
    value: number;
    display?: string;
    hint?: string;
    img?: string | null;
  }>;
  items?: Array<{
    title: string;
    subtitle?: string;
    status?: string;
    percent?: number;
  }>;
}

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'AI';

export const ChatAiMessage = ({
  body,
  metadata,
  searchQuery,
  searchActive,
}: {
  body: string;
  metadata?: Record<string, any> | null;
  searchQuery?: string;
  searchActive?: boolean;
}) => {
  const markdownComponents = useMemo(() => {
    const query = searchQuery?.trim();
    if (!query) return undefined;
    const wrap =
      (Tag: any) =>
      function HighlightedMarkdownNode({ node: _node, ...props }: any) {
        return (
          <Tag {...props}>
            {highlightReactChildren(props.children, query, searchActive)}
          </Tag>
        );
      };
    return {
      p: wrap('p'),
      li: wrap('li'),
      strong: wrap('strong'),
      em: wrap('em'),
      h1: wrap('h1'),
      h2: wrap('h2'),
      h3: wrap('h3'),
      h4: wrap('h4'),
      blockquote: wrap('blockquote'),
      td: wrap('td'),
      th: wrap('th'),
    };
  }, [searchQuery, searchActive]);
  const ai = (metadata?.ai ?? {}) as AiMeta;
  const progress = Array.isArray(ai.progress) ? ai.progress : [];
  const stats = Array.isArray(ai.stats) ? ai.stats : [];
  const items = Array.isArray(ai.items) ? ai.items : [];
  const [copied, setCopied] = useState(false);

  const copyReply = async () => {
    try {
      await navigator.clipboard.writeText(body ?? '');
    } catch {
      const area = document.createElement('textarea');
      area.value = body ?? '';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="w-[300px] max-w-full space-y-2.5 text-left text-ink sm:w-[350px]">
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
          <Bot size={13} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-brand-700">
            {ai.title || 'LearnwithuncleteeAI'}
          </p>
          {ai.subtitle && <p className="text-[10px] text-muted">{ai.subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={() => void copyReply()}
          title={copied ? 'Copied!' : 'Copy AI reply'}
          aria-label="Copy AI reply"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:border-brand-400 hover:text-brand-700"
        >
          {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
        </button>
      </div>

      {stats.length > 0 && (
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-lg border border-line bg-cream/70 px-2.5 py-1.5">
              <p className="truncate text-[9px] font-bold uppercase tracking-wide text-muted">{stat.label}</p>
              <p className="truncate text-xs font-extrabold text-ink">{stat.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="chat-ai-markdown space-y-1.5 text-xs leading-relaxed text-ink [&_li]:ml-4 [&_li]:list-disc [&_p]:my-1 [&_strong]:font-extrabold [&_ul]:my-1 [&_ul]:space-y-1">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSanitize]}
          components={markdownComponents}
        >
          {body || ''}
        </ReactMarkdown>
      </div>

      {progress.length > 0 && (
        <div className="space-y-2 rounded-lg border border-line bg-cream/60 p-2.5">
          {progress.map((row) => {
            const pct = Math.max(0, Math.min(100, Math.round(row.value || 0)));
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center gap-2">
                  {row.img ? (
                    <img src={row.img} alt="" className="h-5 w-5 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-900 text-[8px] font-extrabold text-lime-accent">
                      {initials(row.label)}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-ink">{row.label}</span>
                  <span className="shrink-0 text-[10px] font-extrabold text-brand-800">
                    {row.display ?? `${pct}%`}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full rounded-full ${
                      pct >= 100 ? 'bg-emerald-500' : pct > 0 ? 'bg-brand-500' : 'bg-slate-300'
                    }`}
                  />
                </div>
                {row.hint && <p className="truncate text-[9px] text-muted">{row.hint}</p>}
              </div>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-1.5">
          {items.map((item) => {
            const done = /completed/i.test(String(item.status ?? ''));
            return (
              <div key={item.title} className="rounded-lg border border-line bg-cream/50 px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-bold text-ink">
                    {done ? (
                      <CheckCircle2 size={12} className="shrink-0 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <Circle size={12} className="shrink-0 text-muted" aria-hidden="true" />
                    )}
                    <span className="truncate">{item.title}</span>
                  </span>
                  {item.status && (
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-extrabold uppercase ${
                        done
                          ? 'bg-emerald-100 text-emerald-800'
                          : /progress/i.test(item.status)
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  )}
                </div>
                {item.subtitle && <p className="mt-0.5 text-[10px] text-muted">{item.subtitle}</p>}
                {typeof item.percent === 'number' && (
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(0, Math.min(100, item.percent))}%` }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-brand-500"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
