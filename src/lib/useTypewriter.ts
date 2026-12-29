import { useEffect, useState } from 'react';

export const ASK_PLACEHOLDERS = [
  'Ask anything about Learnwithuncletee…',
  'How do I apply for admission?',
  'What are the school fees?',
  'Book a call with the school',
  'How do I contact the school secretary?',
];

type TypewriterOptions = {
  enabled?: boolean;
  typeMs?: number;
  deleteMs?: number;
  holdMs?: number;
  gapMs?: number;
};

/**
 * Looping typewriter text for placeholders. Disabled while the visitor has
 * typed something, and falls back to the first phrase when the visitor prefers
 * reduced motion.
 */
export function useTypewriter(phrases: string[], options: TypewriterOptions = {}): string {
  const enabled = options.enabled ?? true;
  const typeMs = options.typeMs ?? 48;
  const deleteMs = options.deleteMs ?? 24;
  const holdMs = options.holdMs ?? 1600;
  const gapMs = options.gapMs ?? 320;
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(() => phrases[0]?.slice(0, 1) ?? '');
  const [deleting, setDeleting] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (!enabled || reduced) return;
    const list = phrases.filter(Boolean);
    if (!list.length) return;
    const current = list[index % list.length];
    if (!current) return;
    let delay = deleting ? deleteMs : typeMs;
    if (!deleting && text === current) delay = holdMs;
    if (deleting && text === '') delay = gapMs;

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (text.length < current.length) {
          setText(current.slice(0, text.length + 1));
        } else {
          setDeleting(true);
        }
      } else if (text.length > 0) {
        setText(current.slice(0, text.length - 1));
      } else {
        setDeleting(false);
        setIndex((value) => (value + 1) % list.length);
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [enabled, reduced, phrases, index, text, deleting, typeMs, deleteMs, holdMs, gapMs]);

  if (reduced) return phrases[0] ?? '';
  return text;
}
