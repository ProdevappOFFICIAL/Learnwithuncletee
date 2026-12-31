import { useQuery, type QueryKey } from '@tanstack/react-query';
import { elearnPublic } from '@/lib/elearnApi';

/** Query keys shared with the SSR seeds in web/src/seo/publicData.ts. */
export const elearnKeys = {
  home: ['elearn-home'] as const,
  bootstrap: ['elearn-bootstrap'] as const,
  subjects: ['elearn-subjects'] as const,
  subject: (slug: string) => ['elearn-subject', slug],
  lessons: ['elearn-lessons'] as const,
  lesson: (slug: string) => ['elearn-lesson', slug],
  videos: ['elearn-videos'] as const,
  video: (slug: string) => ['elearn-video', slug],
  practice: ['elearn-practice'] as const,
  practiceExam: (id: string) => ['elearn-practice-exam', id],
  pastQuestions: ['elearn-past-questions'] as const,
  qa: ['elearn-qa'] as const,
  qaThread: (slug: string) => ['elearn-qa-thread', slug],
  leaderboard: ['elearn-leaderboard'] as const,
  news: ['elearn-news'] as const,
  article: (slug: string) => ['elearn-article', slug],
  search: (q: string) => ['elearn-search', q] as const,
};

/** Public Elearn read via the separate api-elearn service. */
export const useElearnPublic = <T,>(
  key: QueryKey,
  path: string | null,
  opts: { enabled?: boolean } = {},
) =>
  useQuery<T>({
    queryKey: key,
    queryFn: async () => {
      const res = await elearnPublic.get<T>(path as string);
      return res.data;
    },
    enabled: Boolean(path) && opts.enabled !== false,
    staleTime: 60_000,
    retry: false,
  });

/** Formats a class slug like "jss2" → "JSS 2" for display. */
export const formatClassSlug = (slug?: string | null) => {
  const value = String(slug ?? '').trim();
  const match = value.match(/^([a-z]+)(\d+)$/i);
  if (!match) return value.toUpperCase();
  return `${match[1].toUpperCase()} ${match[2]}`;
};
