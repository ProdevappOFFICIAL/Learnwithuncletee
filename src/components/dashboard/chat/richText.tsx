import { Children, Fragment, cloneElement, isValidElement, type ReactNode } from 'react';
import { TwemojiText } from './Twemoji';
import { normaliseClientLink } from './chatLinks';

export const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export function splitByQuery(text: string, query: string): HighlightSegment[] {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const re = new RegExp(`(${escapeRegExp(q)})`, 'gi');
  const parts = text.split(re).filter((part) => part !== '');
  return parts.map((part) => ({ text: part, match: part.toLowerCase() === q.toLowerCase() }));
}

/** Wraps case-insensitive search matches in <mark>; active matches are stronger. */
export const HighlightedText = ({
  text,
  query,
  active,
}: {
  text: string;
  query?: string;
  active?: boolean;
}) => {
  const parts = splitByQuery(text, query ?? '');
  if (!query?.trim() || !parts.some((part) => part.match)) {
    return <TwemojiText text={text} />;
  }
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark
            key={index}
            data-search-match={active ? 'current' : 'match'}
            className={
              active
                ? 'scroll-mt-24 rounded-sm bg-amber-300 px-0.5 font-semibold text-ink outline outline-1 outline-offset-1 outline-amber-600'
                : 'rounded-sm bg-amber-200/85 px-0.5 font-semibold text-ink'
            }
          >
            <TwemojiText text={part.text} />
          </mark>
        ) : (
          <Fragment key={index}>
            <TwemojiText text={part.text} />
          </Fragment>
        ),
      )}
    </>
  );
};

const TOKEN_RE = /((?:https?:\/\/|www\.)[^\s<>"'`]+|@[A-Za-z0-9._-]+)/g;

/**
 * Message body renderer: clickable links, highlighted @mentions, Twemoji and
 * inline search highlights, all in one pass.
 */
export const RichText = ({
  text,
  mine,
  query,
  active,
}: {
  text: string;
  mine?: boolean;
  query?: string;
  active?: boolean;
}) => {
  if (!text) return null;
  const parts = text.split(TOKEN_RE);
  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;
        if (/^(?:https?:\/\/|www\.)/i.test(part)) {
          const trailing = /[)\].,;:!?]+$/.exec(part)?.[0] ?? '';
          const hrefPart = trailing ? part.slice(0, -trailing.length) : part;
          const url = normaliseClientLink(hrefPart);
          if (!url) return <HighlightedText key={index} text={part} query={query} active={active} />;
          return (
            <Fragment key={index}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => event.stopPropagation()}
                className={`break-all font-semibold underline decoration-1 underline-offset-2 ${
                  mine ? 'text-lime-accent' : 'text-brand-700'
                }`}
              >
                <HighlightedText text={hrefPart} query={query} active={active} />
              </a>
              {trailing && (
                <HighlightedText text={trailing} query={query} active={active} />
              )}
            </Fragment>
          );
        }
        if (part.startsWith('@')) {
          return (
            <span
              key={index}
              className={mine ? 'font-extrabold text-lime-accent' : 'font-extrabold text-brand-700'}
            >
              <HighlightedText text={part} query={query} active={active} />
            </span>
          );
        }
        return <HighlightedText key={index} text={part} query={query} active={active} />;
      })}
    </>
  );
};

/** Recursively highlight string children inside ReactMarkdown output. */
export const highlightReactChildren = (
  children: ReactNode,
  query?: string,
  active?: boolean,
): ReactNode => {
  if (!query || !query.trim()) return children;
  return Children.map(children, (child) => {
    if (typeof child === 'string') {
      return <HighlightedText text={child} query={query} active={active} />;
    }
    if (typeof child === 'number') return child;
    if (Array.isArray(child)) return highlightReactChildren(child, query, active);
    if (isValidElement(child)) {
      const element = child as React.ReactElement<any>;
      const nested = element.props?.children;
      if (nested === undefined) return child;
      return cloneElement(
        element,
        undefined,
        highlightReactChildren(nested, query, active),
      );
    }
    return child;
  });
};
