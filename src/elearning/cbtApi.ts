import { elearnRequest } from '@/lib/elearnApi';
import type { CbtSessionInProgress, CbtSessionStart, PracticeResult } from './types';

export interface CbtCreatePayload {
  mode: 'CUSTOM' | 'PRESET';
  examTypeSlug: string;
  subjects: Array<{ subjectSlug: string; count?: number }>;
  durationMins?: number;
  years?: Array<string | number>;
  examSchoolId?: string;
  yearStrategy?: 'RANDOM' | 'BALANCED' | 'LATEST';
  maxPerYear?: number | null;
  difficulty?: string;
  topic?: string;
}

const SESSION_TOKEN_PREFIX = 'lwu_elearn_cbt_token_';
const SESSION_RESULT_PREFIX = 'lwu_elearn_cbt_result_';

export const saveCbtToken = (sessionId: string, token: string) => {
  try {
    sessionStorage.setItem(SESSION_TOKEN_PREFIX + sessionId, token);
  } catch {
    /* ignore */
  }
};

export const readCbtToken = (sessionId: string): string | null => {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_PREFIX + sessionId);
  } catch {
    return null;
  }
};

export const saveCbtResultLocal = (sessionId: string, result: PracticeResult) => {
  try {
    sessionStorage.setItem(SESSION_RESULT_PREFIX + sessionId, JSON.stringify(result));
  } catch {
    /* ignore */
  }
};

export const readCbtResultLocal = (sessionId: string): PracticeResult | null => {
  try {
    const raw = sessionStorage.getItem(SESSION_RESULT_PREFIX + sessionId);
    return raw ? (JSON.parse(raw) as PracticeResult) : null;
  } catch {
    return null;
  }
};

const cbtRequest = <T,>(
  path: string,
  opts: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
    query?: Record<string, string | number | boolean | undefined>;
  } = {},
) =>
  elearnRequest<T>('learner', `/public/elearn${path}`, {
    method: opts.method ?? 'GET',
    body: opts.body,
    headers: opts.headers,
    query: opts.query,
  });

export const createCbtSession = async (payload: CbtCreatePayload): Promise<CbtSessionStart> => {
  const res = await cbtRequest<CbtSessionStart>('/cbt/sessions', { method: 'POST', body: payload });
  if (res.data?.id && res.data?.accessToken) saveCbtToken(res.data.id, res.data.accessToken);
  return res.data;
};

export const getCbtSession = async (sessionId: string, token: string): Promise<CbtSessionInProgress> => {
  const res = await cbtRequest<CbtSessionInProgress>(`/cbt/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { 'x-cbt-token': token },
  });
  return res.data;
};

export const saveCbtSession = async (
  sessionId: string,
  token: string,
  payload: { answers: Record<string, number>; flagged: string[] },
) => {
  try {
    await cbtRequest(`/cbt/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      body: payload,
      headers: { 'x-cbt-token': token },
    });
  } catch {
    /* autosave is best-effort */
  }
};

export const submitCbtSession = async (
  sessionId: string,
  token: string,
  payload: { answers: Record<string, number>; timeSpentSec: number },
): Promise<PracticeResult> => {
  const res = await cbtRequest<PracticeResult>(`/cbt/sessions/${encodeURIComponent(sessionId)}/submit`, {
    method: 'POST',
    body: payload,
    headers: { 'x-cbt-token': token },
  });
  const result = res.data;
  // Backend returns the full result shape; examType/subjects/config come from the session wrapper in some paths.
  saveCbtResultLocal(sessionId, result);
  return result;
};

export const getCbtResult = async (sessionId: string, token: string): Promise<PracticeResult> => {
  const res = await cbtRequest<PracticeResult>(`/cbt/sessions/${encodeURIComponent(sessionId)}/result`, {
    headers: { 'x-cbt-token': token },
  });
  saveCbtResultLocal(sessionId, res.data);
  return res.data;
};
