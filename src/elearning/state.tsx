import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { elearnApi } from '@/lib/elearnApi';
import { useElearnLearner } from './auth/ElearnAuthContext';
import type { ElearnMeOverview, PracticeResult } from './types';

export type ElearningResultRecord = PracticeResult;

interface ElearningStateShape {
  completedLessons: string[];
  bookmarks: string[];
  results: ElearningResultRecord[];
}

interface ElearningContextValue extends ElearningStateShape {
  hydrated: boolean;
  syncing: boolean;
  toggleLesson: (slug: string) => void;
  toggleBookmark: (id: string) => void;
  addResult: (result: ElearningResultRecord) => void;
  isCompleted: (slug: string) => boolean;
  isBookmarked: (id: string) => boolean;
}

const STORAGE_KEY = 'lwu_elearning_v1';
const EMPTY: ElearningStateShape = { completedLessons: [], bookmarks: [], results: [] };

const ElearningStateContext = createContext<ElearningContextValue | null>(null);

const readGuestState = (): ElearningStateShape => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    return {
      completedLessons: Array.isArray(parsed?.completedLessons) ? parsed.completedLessons : [],
      bookmarks: Array.isArray(parsed?.bookmarks) ? parsed.bookmarks : [],
      results: Array.isArray(parsed?.results) ? parsed.results : [],
    };
  } catch {
    return EMPTY;
  }
};

/**
 * Learner progress store.
 * - Signed-in Elearn students: synced with api-elearn (/api/me/elearn).
 * - Guests: saved in localStorage on this device.
 */
export const ElearningStateProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useElearnLearner();
  const [state, setState] = useState<ElearningStateShape>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const userIdRef = useRef<string | null>(null);

  const loadServerOverview = useCallback(async () => {
    try {
      setSyncing(true);
      const res = await elearnApi.get<ElearnMeOverview>('learner', '/me/elearn/overview');
      const data = res.data;
      setState({
        completedLessons: data.completedLessons ?? [],
        bookmarks: data.bookmarks ?? [],
        results: Array.isArray(data.results) ? data.results : [],
      });
    } catch {
      /* keep whatever progress we have on screen */
    } finally {
      setSyncing(false);
    }
  }, []);

  // Hydrate when auth settles: server overview for students, localStorage for guests.
  useEffect(() => {
    if (authLoading) return;
    let active = true;
    (async () => {
      if (user) {
        userIdRef.current = user.id;
        await loadServerOverview();
      } else {
        userIdRef.current = null;
        if (active) setState(readGuestState());
      }
      if (active) setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, [authLoading, user, loadServerOverview]);

  // Persist guest progress only; student progress lives in the Elearn DB.
  useEffect(() => {
    if (!hydrated || userIdRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* private mode — keep in memory only */
    }
  }, [state, hydrated]);

  const toggleLesson = useCallback(
    (slug: string) => {
      const signedIn = Boolean(userIdRef.current);
      if (signedIn) {
        elearnApi
          .post<{ completed: boolean; completedLessons: string[] }>(
            'learner',
            `/me/elearn/lessons/${encodeURIComponent(slug)}/complete`,
          )
          .then((res) => {
            setState((prev) => ({ ...prev, completedLessons: res.data.completedLessons ?? [] }));
          })
          .catch(() => {});
        return;
      }
      setState((prev) => ({
        ...prev,
        completedLessons: prev.completedLessons.includes(slug)
          ? prev.completedLessons.filter((item) => item !== slug)
          : [...prev.completedLessons, slug],
      }));
    },
    [],
  );

  const toggleBookmark = useCallback(
    (id: string) => {
      const signedIn = Boolean(userIdRef.current);
      if (signedIn) {
        const isVideo = id.startsWith('video:');
        elearnApi
          .post<{ bookmarked: boolean; bookmarks: string[] }>('learner', '/me/elearn/bookmarks', {
            targetType: isVideo ? 'VIDEO' : 'LESSON',
            targetId: isVideo ? id.slice(6) : id,
          })
          .then((res) => {
            setState((prev) => ({ ...prev, bookmarks: res.data.bookmarks ?? [] }));
          })
          .catch(() => {});
        return;
      }
      setState((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.includes(id)
          ? prev.bookmarks.filter((item) => item !== id)
          : [...prev.bookmarks, id],
      }));
    },
    [],
  );

  const addResult = useCallback((result: ElearningResultRecord) => {
    setState((prev) => ({ ...prev, results: [result, ...prev.results].slice(0, 25) }));
  }, []);

  const value = useMemo<ElearningContextValue>(
    () => ({
      ...state,
      hydrated,
      syncing,
      toggleLesson,
      toggleBookmark,
      addResult,
      isCompleted: (slug) => state.completedLessons.includes(slug),
      isBookmarked: (id) => state.bookmarks.includes(id),
    }),
    [state, hydrated, syncing, toggleLesson, toggleBookmark, addResult],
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
      syncing: false,
      toggleLesson: () => undefined,
      toggleBookmark: () => undefined,
      addResult: () => undefined,
      isCompleted: () => false,
      isBookmarked: () => false,
    };
  }
  return ctx;
};
