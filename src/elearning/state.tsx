import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface ElearningResultRecord {
  id: string;
  examId: string;
  examTitle: string;
  score: number;
  total: number;
  percent: number;
  timeSpentSec: number;
  date: string;
  answers: Record<string, number>;
}

interface ElearningStateShape {
  completedLessons: string[];
  bookmarks: string[];
  results: ElearningResultRecord[];
}

interface ElearningContextValue extends ElearningStateShape {
  hydrated: boolean;
  toggleLesson: (id: string) => void;
  toggleBookmark: (id: string) => void;
  addResult: (result: ElearningResultRecord) => void;
  isCompleted: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
}

const STORAGE_KEY = 'lwu_elearning_v1';
const EMPTY: ElearningStateShape = { completedLessons: [], bookmarks: [], results: [] };

const ElearningStateContext = createContext<ElearningContextValue | null>(null);

export const ElearningStateProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<ElearningStateShape>(EMPTY);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setState({
          completedLessons: Array.isArray(parsed?.completedLessons) ? parsed.completedLessons : [],
          bookmarks: Array.isArray(parsed?.bookmarks) ? parsed.bookmarks : [],
          results: Array.isArray(parsed?.results) ? parsed.results : [],
        });
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* private mode — keep in memory only */
    }
  }, [state, hydrated]);

  const value = useMemo<ElearningContextValue>(
    () => ({
      ...state,
      hydrated,
      toggleLesson: (id) =>
        setState((prev) => ({
          ...prev,
          completedLessons: prev.completedLessons.includes(id)
            ? prev.completedLessons.filter((item) => item !== id)
            : [...prev.completedLessons, id],
        })),
      toggleBookmark: (id) =>
        setState((prev) => ({
          ...prev,
          bookmarks: prev.bookmarks.includes(id)
            ? prev.bookmarks.filter((item) => item !== id)
            : [...prev.bookmarks, id],
        })),
      addResult: (result) =>
        setState((prev) => ({ ...prev, results: [result, ...prev.results].slice(0, 25) })),
      isCompleted: (id) => state.completedLessons.includes(id),
      isBookmarked: (id) => state.bookmarks.includes(id),
    }),
    [state, hydrated],
  );

  return (
    <ElearningStateContext.Provider value={value}>{children}</ElearningStateContext.Provider>
  );
};

export const useElearning = (): ElearningContextValue => {
  const ctx = useContext(ElearningStateContext);
  if (!ctx) {
    return {
      ...EMPTY,
      hydrated: false,
      toggleLesson: () => undefined,
      toggleBookmark: () => undefined,
      addResult: () => undefined,
      isCompleted: () => false,
      isBookmarked: () => false,
    };
  }
  return ctx;
};
