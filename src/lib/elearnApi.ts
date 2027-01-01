/**
 * Typed fetch client for the separate Learnwithuncletee Elearn API (api-elearn).
 *
 * - Base URL comes from PUBLIC_ENV__ELEARN_API_URL / VITE_ELEARN_API_URL.
 *   Production has no hard-coded fallback: set the env var at build time.
 *   In development it falls back to http://localhost:4100/api.
 * - Learner (student) and Staff (admin/member) sessions use completely
 *   separate token slots, so a staff admin session never leaks into the public
 *   Elearning site and vice-versa.
 * - Bearer tokens only (no cookies, no credentials) so the school API's
 *   cookie session can never collide with Elearn.
 */

export type ElearnScope = 'learner' | 'staff';

/**
 * The Elearn API mounts every route under `/api`. Accept an env value with or
 * without that suffix (e.g. `https://api.example.com` or
 * `https://api.example.com/api`) and normalise it to the `/api` base.
 */
const ensureApiSuffix = (value: string): string => {
  const cleaned = value.trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  try {
    const url = new URL(cleaned);
    const path = url.pathname.replace(/\/+$/, '');
    if (!path || path === '/') url.pathname = '/api';
    else if (!/\/api$/i.test(path)) url.pathname = `${path}/api`;
    return url.toString().replace(/\/$/, '');
  } catch {
    return /\/api$/i.test(cleaned) ? cleaned : `${cleaned}/api`;
  }
};

const configuredBase = ensureApiSuffix(
  (import.meta.env.PUBLIC_ENV__ELEARN_API_URL as string | undefined) ??
    (import.meta.env.VITE_ELEARN_API_URL as string | undefined) ??
    '',
);

if (!configuredBase && import.meta.env.PROD && typeof window !== 'undefined') {
  console.error(
    '[Elearn] PUBLIC_ENV__ELEARN_API_URL is not set. Set it to the production Elearn API URL.',
  );
}

export const ELEARN_API_BASE = configuredBase || (import.meta.env.DEV ? 'http://localhost:4100/api' : '');

const TOKEN_KEYS: Record<ElearnScope, { access: string; refresh: string }> = {
  learner: { access: 'lwu_elearn_learner_access', refresh: 'lwu_elearn_learner_refresh' },
  staff: { access: 'lwu_elearn_staff_access', refresh: 'lwu_elearn_staff_refresh' },
};
const DEVICE_KEY = 'lwu_elearn_device_id';

const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key) ?? null;
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    /* private mode — ignore */
  }
};

export const getElearnDeviceId = (): string => {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `elearn-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return `elearn-${Math.random().toString(36).slice(2)}`;
  }
};

export const elearnDeviceInfo = () => ({
  deviceId: getElearnDeviceId(),
  deviceName: typeof navigator !== 'undefined' ? String(navigator.userAgent || 'Browser').slice(0, 100) : 'Browser',
});

export const elearnTokenStore = {
  access: (scope: ElearnScope) => read(TOKEN_KEYS[scope].access),
  refresh: (scope: ElearnScope) => read(TOKEN_KEYS[scope].refresh),
  set: (scope: ElearnScope, tokens: { accessToken?: string | null; refreshToken?: string | null }) => {
    if (tokens.accessToken !== undefined) write(TOKEN_KEYS[scope].access, tokens.accessToken);
    if (tokens.refreshToken !== undefined) write(TOKEN_KEYS[scope].refresh, tokens.refreshToken);
  },
  clear: (scope: ElearnScope) => {
    write(TOKEN_KEYS[scope].access, null);
    write(TOKEN_KEYS[scope].refresh, null);
  },
  has: (scope: ElearnScope) => Boolean(read(TOKEN_KEYS[scope].access)),
};

/** Clear the staff (console) session — also called when the school admin signs out. */
export const clearElearnStaffSession = () => elearnTokenStore.clear('staff');
export const clearElearnLearnerSession = () => elearnTokenStore.clear('learner');

export class ElearnApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Query = Record<string, string | number | boolean | undefined>;

interface RequestOptions {
  method?: string;
  body?: unknown;
  query?: Query;
  /** Set false for public endpoints that should not send a token. Defaults to true when a scope is given. */
  auth?: boolean;
  headers?: Record<string, string>;
}

const refreshPromises: Partial<Record<ElearnScope, Promise<string>>> = {};

async function refreshAccessToken(scope: ElearnScope): Promise<string> {
  if (!refreshPromises[scope]) {
    refreshPromises[scope] = (async () => {
      const refreshToken = elearnTokenStore.refresh(scope);
      if (!refreshToken) throw new ElearnApiError(401, 'Session expired');
      let res: Response;
      try {
        res = await fetch(`${ELEARN_API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken, ...elearnDeviceInfo() }),
        });
      } catch {
        throw new ElearnApiError(0, 'Could not reach the Elearn service. Please try again.');
      }
      let payload: any = null;
      try {
        payload = await res.json();
      } catch {
        /* ignore */
      }
      if (res.status === 401 || res.status === 403) {
        throw new ElearnApiError(res.status, payload?.message ?? 'Session expired');
      }
      if (!res.ok || !payload?.data?.accessToken) {
        throw new ElearnApiError(res.status || 0, payload?.message ?? 'Could not refresh the session.');
      }
      elearnTokenStore.set(scope, {
        accessToken: payload.data.accessToken,
        refreshToken: payload.data.refreshToken ?? refreshToken,
      });
      return payload.data.accessToken as string;
    })().finally(() => {
      delete refreshPromises[scope];
    });
  }
  return refreshPromises[scope] as Promise<string>;
}

function expireScope(scope: ElearnScope) {
  elearnTokenStore.clear(scope);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lwu:elearn-session-expired', { detail: { scope } }));
  }
}

export async function elearnRequest<T = any>(
  scope: ElearnScope | null,
  path: string,
  opts: RequestOptions = {},
): Promise<{ data: T; meta?: any; message?: string }> {
  if (!ELEARN_API_BASE) {
    throw new ElearnApiError(0, 'Elearn API URL is not configured.');
  }
  const { method = 'GET', body, query, auth = scope !== null } = opts;
  let normalizedPath = path.startsWith('/') ? path : `/${path}`;
  // Staff-scope calls are Elearn console endpoints, hosted under
  // `/api/admin/elearn/*` on api-elearn. Auth endpoints (`/auth/me`, etc.) stay
  // at `/api/auth/*`. Callers pass short console paths like `/subjects`.
  if (
    scope === 'staff' &&
    !normalizedPath.startsWith('/auth/') &&
    normalizedPath !== '/admin/elearn' &&
    !normalizedPath.startsWith('/admin/elearn/')
  ) {
    normalizedPath = `/admin/elearn${normalizedPath}`;
  }
  // `/auth/me` is a protected session check — allow the silent refresh path
  // for it; credential/refresh endpoints themselves must never be retried.
  const isAuthEndpoint =
    normalizedPath.startsWith('/auth/') && normalizedPath !== '/auth/me';
  const url = new URL(`${ELEARN_API_BASE}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
    }
  }

  const send = async (token: string | null) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(opts.headers ?? {}) };
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    return fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  const readPayload = async (res: Response) => {
    try {
      return await res.json();
    } catch {
      return null;
    }
  };

  let res: Response;
  try {
    res = await send(auth && scope ? elearnTokenStore.access(scope) : null);
  } catch {
    throw new ElearnApiError(0, 'Could not reach the Elearn service. Please try again.');
  }
  let payload = await readPayload(res);

  if (res.status === 401 && auth && scope && !isAuthEndpoint) {
    try {
      const fresh = await refreshAccessToken(scope);
      res = await send(fresh);
      payload = await readPayload(res);
    } catch (err) {
      if (err instanceof ElearnApiError && (err.status === 401 || err.status === 403)) {
        expireScope(scope);
        throw new ElearnApiError(401, 'Session expired. Please sign in again.');
      }
      throw err;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && auth && scope && !isAuthEndpoint) expireScope(scope);
    throw new ElearnApiError(res.status, payload?.message ?? `Request failed (${res.status})`);
  }
  return { data: payload?.data as T, meta: payload?.meta, message: payload?.message };
}

/**
 * Staff-scope Server-Sent Events helper. Performs the same auth/refresh flow
 * as `elearnRequest`, then parses `event:` / `data:` frames and invokes
 * `onEvent` for each frame until the stream ends.
 */
export async function elearnStaffStream(
  path: string,
  body: unknown,
  opts: { onEvent: (event: string, data: any) => void; signal?: AbortSignal },
): Promise<void> {
  if (!ELEARN_API_BASE) {
    throw new ElearnApiError(0, 'Elearn API URL is not configured.');
  }
  let normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!normalizedPath.startsWith('/admin/elearn/')) {
    normalizedPath = `/admin/elearn${normalizedPath}`;
  }
  const url = `${ELEARN_API_BASE}${normalizedPath}`;
  const send = (token: string | null) =>
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body ?? {}),
      signal: opts.signal,
    });

  let res: Response;
  try {
    res = await send(elearnTokenStore.access('staff'));
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
    throw new ElearnApiError(0, 'Could not reach the Elearn service. Please try again.');
  }

  if (res.status === 401) {
    try {
      const fresh = await refreshAccessToken('staff');
      res = await send(fresh);
    } catch (err: any) {
      if (err?.name === 'AbortError') throw err;
      if (err instanceof ElearnApiError && (err.status === 401 || err.status === 403)) {
        expireScope('staff');
        throw new ElearnApiError(401, 'Session expired. Please sign in again.');
      }
      throw err;
    }
  }

  if (!res.ok) {
    let payload: any = null;
    try {
      payload = await res.json();
    } catch {
      /* ignore */
    }
    if (res.status === 401) expireScope('staff');
    throw new ElearnApiError(res.status, payload?.message ?? `Request failed (${res.status})`);
  }
  if (!res.body) {
    throw new ElearnApiError(0, 'The server returned an empty response.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const dispatch = (block: string) => {
    const lines = block.split(/\r?\n/);
    let event = 'message';
    const dataLines: string[] = [];
    for (const line of lines) {
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('event:')) event = line.slice(6).trim() || 'message';
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
    }
    if (!dataLines.length) return;
    const raw = dataLines.join('\n');
    let parsed: any = raw;
    try {
      parsed = JSON.parse(raw);
    } catch {
      /* keep raw string */
    }
    opts.onEvent(event, parsed);
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let index = buffer.indexOf('\n\n');
      while (index !== -1) {
        const block = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        dispatch(block);
        index = buffer.indexOf('\n\n');
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) dispatch(buffer.trim());
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
    throw new ElearnApiError(0, 'The AI response stream was interrupted.');
  }
}

export const elearnApi = {
  get: <T = any>(scope: ElearnScope | null, path: string, query?: Query) =>
    elearnRequest<T>(scope, path, { method: 'GET', query }),
  post: <T = any>(scope: ElearnScope | null, path: string, body?: unknown) =>
    elearnRequest<T>(scope, path, { method: 'POST', body: body ?? {} }),
  put: <T = any>(scope: ElearnScope | null, path: string, body?: unknown) =>
    elearnRequest<T>(scope, path, { method: 'PUT', body: body ?? {} }),
  patch: <T = any>(scope: ElearnScope | null, path: string, body?: unknown) =>
    elearnRequest<T>(scope, path, { method: 'PATCH', body: body ?? {} }),
  del: <T = any>(scope: ElearnScope | null, path: string) =>
    elearnRequest<T>(scope, path, { method: 'DELETE' }),
};

/**
 * Public Elearn reads (no Authorization header) used by SSR-safe React Query
 * hooks. Every public endpoint lives under `/api/public/elearn/*`, so paths
 * like `/home` or `/subjects/mathematics` are normalised to that prefix.
 */
export const elearnPublic = {
  get: <T = any>(path: string, query?: Query) => {
    let normalized = path.startsWith('/') ? path : `/${path}`;
    if (normalized !== '/public/elearn' && !normalized.startsWith('/public/elearn/')) {
      normalized = `/public/elearn${normalized}`;
    }
    return elearnRequest<T>(null, normalized, { method: 'GET', query, auth: false });
  },
};
