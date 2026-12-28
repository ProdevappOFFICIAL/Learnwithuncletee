import { Fragment, type ReactNode } from 'react';

const TWEMOJI_BASE = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/';

let segmenter: any = null;
if (typeof Intl !== 'undefined' && typeof (Intl as any).Segmenter === 'function') {
  segmenter = new (Intl as any).Segmenter(undefined, { granularity: 'grapheme' });
}

let emojiRe: RegExp;
try {
  emojiRe = new RegExp('[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20e3]', 'u');
} catch {
  emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u20e3]/u;
}

function isEmojiGrapheme(value: string) {
  return emojiRe.test(value) && value !== '\u20e3';
}

function codepointFileName(emoji: string) {
  const codepoints: string[] = [];
  for (const char of Array.from(emoji)) {
    const cp = char.codePointAt(0);
    if (cp === undefined) continue;
    const hex = cp.toString(16);
    if (hex === 'fe0f' || hex === 'fe0e') continue;
    codepoints.push(hex);
  }
  return codepoints.join('-');
}

export function twemojiUrl(emoji: string) {
  const name = codepointFileName(emoji);
  return name ? `${TWEMOJI_BASE}${name}.svg` : '';
}

export function TwemojiChar({ emoji, className = '' }: { emoji: string; className?: string }) {
  const url = twemojiUrl(emoji);
  if (!url) return <span className={className}>{emoji}</span>;
  return (
    <img
      src={url}
      alt={emoji}
      draggable={false}
      loading="lazy"
      className={`twemoji inline-block align-[-0.15em] ${className}`.trim()}
      style={{ width: '1.2em', height: '1.2em' }}
    />
  );
}

/** Renders text with every emoji replaced by its jdecked/twemoji SVG. */
export function TwemojiText({ text, className = '' }: { text: string; className?: string }) {
  const value = String(text ?? '');
  const segments: string[] = segmenter
    ? Array.from(segmenter.segment(value), (item: any) => String(item.segment))
    : Array.from(value);
  const nodes: ReactNode[] = [];
  let buffer = '';
  const flush = (key: string) => {
    if (!buffer) return;
    nodes.push(<Fragment key={key}>{buffer}</Fragment>);
    buffer = '';
  };
  segments.forEach((segment, index) => {
    if (isEmojiGrapheme(segment)) {
      flush(`t-${index}`);
      nodes.push(<TwemojiChar key={`e-${index}`} emoji={segment} />);
    } else {
      buffer += segment;
    }
  });
  flush('t-end');
  return <span className={className}>{nodes}</span>;
}
