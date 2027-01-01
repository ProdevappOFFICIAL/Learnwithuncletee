import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

const baseSchema: any = defaultSchema;
const mathSchema = {
  ...baseSchema,
  tagNames: Array.from(new Set([...(baseSchema.tagNames ?? []), 'u'])),
  protocols: {
    ...(baseSchema.protocols ?? {}),
    src: Array.from(new Set([...(baseSchema.protocols?.src ?? []), 'data'])),
  },
  attributes: {
    ...(baseSchema.attributes ?? {}),
    code: [['className', 'language-math', 'math-inline', 'math-display', /^language-./]],
  },
};

export interface RichTextProps {
  content?: string | null;
  className?: string;
  blankValues?: Record<string, string>;
  onBlankChange?: (id: string, value: string) => void;
  blankDisabled?: boolean;
  blankStates?: Record<string, boolean | undefined>;
}

/**
 * Public / admin renderer for rich question content: Markdown, GFM tables,
 * KaTeX formulas ($...$ / $$...$$) and inline fill-in-the-gap inputs.
 */
export const RichText = ({
  content,
  className = '',
  blankValues,
  onBlankChange,
  blankDisabled,
  blankStates,
}: RichTextProps) => {
  const source = String(content ?? '')
    .replace(/\[\[blank:(\d+)\]\]/g, '[____](#blank-$1)')
    .trim();
  if (!source) return null;

  return (
    <div className={`rich-content ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, mathSchema], [rehypeKatex, { throwOnError: false, strict: false }]]}
        components={{
          a: (props: any) => {
            const href = String(props?.href ?? '');
            const blankMatch = href.match(/^#blank-(\d+)$/);
            if (blankMatch) {
              const id = blankMatch[1];
              if (onBlankChange) {
                const state = blankStates?.[id];
                return (
                  <input
                    type="text"
                    value={blankValues?.[id] ?? ''}
                    disabled={blankDisabled}
                    onChange={(event) => onBlankChange(id, event.target.value)}
                    aria-label={`Blank ${id}`}
                    autoComplete="off"
                    spellCheck={false}
                    className={`rich-blank-input ${state === true ? 'is-correct' : state === false ? 'is-wrong' : ''}`}
                  />
                );
              }
              return (
                <span className="rich-blank-static" aria-label={`Blank ${id}`}>
                  {blankValues?.[id] || '____'}
                </span>
              );
            }
            return (
              <a href={href || undefined} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                {props.children}
              </a>
            );
          },
          table: (props: any) => (
            <div className="rich-table-wrap">
              <table>{props.children}</table>
            </div>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
};
