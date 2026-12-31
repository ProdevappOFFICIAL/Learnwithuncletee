/**
 * Host helpers for serving the Elearning app at elearning.learnwithuncletee.org
 * as well as the legacy /elearning path on the main school website.
 *
 * On the subdomain the public URL is the clean root path (e.g. /study,
 * /lessons/:slug). On the main domain the canonical prefix is /elearning.
 */

export const ELEARN_SUBDOMAIN = 'elearning.learnwithuncletee.org';
export const ELEARN_ORIGIN = `https://${ELEARN_SUBDOMAIN}`;

/** Main school website origin used for links back from the Elearn subdomain. */
export const SCHOOL_ORIGIN = 'https://www.learnwithuncletee.org';

export const isElearnHostname = (host?: string | null): boolean => {
  const hostname = String(host ?? '').trim().toLowerCase().split(':')[0];
  return hostname === ELEARN_SUBDOMAIN || hostname === 'elearning.localhost';
};

export const hostFromHeaders = (
  headers?: Record<string, string | undefined> | null,
): string => {
  if (!headers) return '';
  return headers['x-forwarded-host'] || headers.host || headers[':authority'] || '';
};

export const isElearnHostFromHeaders = (
  headers?: Record<string, string | undefined> | null,
): boolean => isElearnHostname(hostFromHeaders(headers));

/** Strip a leading /elearning prefix, preserving search/hash suffixes. */
export const normaliseElearnPath = (value: string): string => {
  if (typeof value !== 'string' || !value) return value;
  if (value === '/elearning') return '/';
  if (value.startsWith('/elearning/')) return value.slice('/elearning'.length);
  if (value.startsWith('/elearning?') || value.startsWith('/elearning#')) {
    return `/${value.slice('/elearning'.length)}`;
  }
  return value;
};

/** Convert an internal /elearning/... href into a clean subdomain href. */
export const elearnHref = (value: string, isElearnHost: boolean): string =>
  isElearnHost ? normaliseElearnPath(value) : value;

/** Convert a clean path (or /elearning path) into an Elearn path for the active host. */
export const toElearnPath = (value: string, isElearnHost: boolean): string => {
  const raw = String(value ?? '').trim();
  if (!raw) return isElearnHost ? '/' : '/elearning';
  if (isElearnHost) return normaliseElearnPath(raw);
  const clean = normaliseElearnPath(raw);
  if (clean === '/') return '/elearning';
  return `/elearning${clean.startsWith('/') ? clean : `/${clean}`}`;
};

/** Validate a ?redirect= value after login and map it to the active host. */
export const resolveElearnRedirect = (
  value: string | null | undefined,
  isElearnHost: boolean,
): string => {
  const raw = String(value ?? '').trim();
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return isElearnHost ? '/me' : '/elearning/me';
  }
  return toElearnPath(raw, isElearnHost);
};

/** Link back to the main school website from either host. */
export const schoolSiteHref = (path: string, isElearnHost: boolean): string => {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (!isElearnHost) return clean;
  return clean === '/' ? SCHOOL_ORIGIN : `${SCHOOL_ORIGIN}${clean}`;
};
