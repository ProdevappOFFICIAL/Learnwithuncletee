import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';

/**
 * SSR-friendly, sanitised markdown renderer for public news articles.
 * Unlike the admin MDXEditor viewer it renders inside the initial server HTML,
 * so search engines see the complete article text without executing JS.
 */
export const ArticleBody = ({ markdown, className = '' }: { markdown: string; className?: string }) => (
  <div className={`article-body ${className}`.trim()}>
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
      {markdown || ''}
    </ReactMarkdown>
  </div>
);
