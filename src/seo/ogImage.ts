/**
 * Absolute site URL + crawler-friendly OG image URL helpers for client-side
 * metadata (Vike SSR uses its own env-aware equivalent in publicData.ts).
 */
export const SITE_ORIGIN = (
  (import.meta.env.PUBLIC_ENV__SITE_URL as string | undefined) ||
  (import.meta.env.VITE_SITE_URL as string | undefined) ||
  'https://www.learnwithuncletee.org'
).replace(/\/$/, '');

const API_ORIGIN = (() => {
  const productionOrigin = 'https://blog.learnwithuncletee.org';
  const localOrigin = 'http://localhost:4000';
  const configured = (
    (import.meta.env.PUBLIC_ENV__API_URL as string | undefined) ||
    (import.meta.env.VITE_API_URL as string | undefined) ||
    ''
  ).replace(/\/$/, '');
  const normalised = configured.startsWith('/')
    ? `${import.meta.env.PROD ? productionOrigin : ''}${configured}`
    : configured;
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(normalised);
  const base =
    normalised && !(import.meta.env.PROD && isLocal)
      ? normalised
      : import.meta.env.PROD
        ? `${productionOrigin}/api`
        : `${localOrigin}/api`;
  return base.replace(/\/api\/?$/, '');
})();

export const absoluteAssetUrl = (value?: string | null, fallback = '/school.JPG') => {
  const raw = String(value || fallback).trim() || fallback;
  if (/^(https?:|data:)/i.test(raw)) return raw;
  return `${SITE_ORIGIN}${raw.startsWith('/') ? raw : `/${raw}`}`;
};

/** Returns a stable 1200x630 JPEG URL served by /api/og/image. */
export const ogImageUrl = (value?: string | null, fallback = '/school.JPG') => {
  const absolute = absoluteAssetUrl(value, fallback);
  return `${API_ORIGIN}/api/og/image?src=${encodeURIComponent(absolute)}`;
};
