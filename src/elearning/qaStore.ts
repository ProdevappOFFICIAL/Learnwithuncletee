import type { QaAnswer, QaThread } from './types';
import { QA_THREADS } from './data/mock';

/**
 * Device-local storage for questions and answers added from the UI.
 * Phase 1 is UI-first, so newly asked questions live in localStorage until
 * the Elearning backend is connected.
 */
const THREADS_KEY = 'lwu_elearning_qa_threads_v1';
const ANSWERS_KEY = 'lwu_elearning_qa_answers_v1';

const canUseStorage = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const readJson = <T,>(key: string, fallback: T): T => {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown) => {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable or full — keep in-memory only */
  }
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72) || 'question';

export const getUserThreads = (): QaThread[] => {
  const rows = readJson<QaThread[]>(THREADS_KEY, []);
  return Array.isArray(rows) ? rows : [];
};

export const getUserAnswers = (): Record<string, QaAnswer[]> => {
  const rows = readJson<Record<string, QaAnswer[]>>(ANSWERS_KEY, {});
  return rows && typeof rows === 'object' ? rows : {};
};

export const addUserThread = (input: {
  title: string;
  body: string;
  category: QaThread['category'];
  subjectSlug: string;
  author: string;
  authorRole: string;
}): QaThread => {
  const existing = getUserThreads();
  const taken = new Set([
    ...QA_THREADS.map((thread) => thread.slug),
    ...existing.map((thread) => thread.slug),
  ]);
  const base = slugify(input.title);
  let slug = base;
  let suffix = 2;
  while (taken.has(slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  const thread: QaThread = {
    slug,
    title: input.title,
    body: input.body,
    category: input.category,
    subjectSlug: input.subjectSlug,
    author: input.author,
    authorRole: input.authorRole,
    createdAt: 'Just now',
    views: 1,
    upvotes: 0,
    tags: [],
    answers: [],
  };
  writeJson(THREADS_KEY, [thread, ...existing].slice(0, 50));
  return thread;
};

export const addUserAnswer = (slug: string, answer: QaAnswer) => {
  const existing = getUserAnswers();
  const list = Array.isArray(existing[slug]) ? existing[slug] : [];
  writeJson(ANSWERS_KEY, { ...existing, [slug]: [...list, answer] });
};
