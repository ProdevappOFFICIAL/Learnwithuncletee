import { API_BASE } from './api';

export type SitePreset =
  | 'NONE'
  | 'NOT_FOUND'
  | 'OVERLOADED'
  | 'DOMAIN_EXPIRED'
  | 'HOSTING_SUSPENDED'
  | 'CUSTOM';

export interface SiteStatus {
  shutdown: boolean;
  preset: SitePreset;
  title: string;
  message: string;
  statusCode: number;
  updatedAt?: string | null;
}

export const DEFAULT_SITE_STATUS: SiteStatus = {
  shutdown: false,
  preset: 'NONE',
  title: '',
  message: '',
  statusCode: 200,
  updatedAt: null,
};

export const normalizeSiteStatus = (value: any): SiteStatus => {
  if (!value || typeof value !== 'object') return { ...DEFAULT_SITE_STATUS };
  return {
    shutdown: Boolean(value.shutdown),
    preset: typeof value.preset === 'string' ? value.preset : value.shutdown ? 'CUSTOM' : 'NONE',
    title: String(value.title ?? ''),
    message: String(value.message ?? ''),
    statusCode: Number.isFinite(Number(value.statusCode)) ? Number(value.statusCode) : value.shutdown ? 503 : 200,
    updatedAt: value.updatedAt ?? null,
  };
};

/** Public site status — no auth/refresh logic so it works while the site is shut down. */
export async function fetchPublicSiteStatus(): Promise<SiteStatus> {
  try {
    const res = await fetch(`${API_BASE}/site-status`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return { ...DEFAULT_SITE_STATUS };
    const payload = await res.json();
    return normalizeSiteStatus(payload?.data);
  } catch {
    return { ...DEFAULT_SITE_STATUS };
  }
}
