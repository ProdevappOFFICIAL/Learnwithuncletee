import type { PageContext } from 'vike/types';
import { isElearnHostFromHeaders } from '@/elearning/hostUtils';

const staticPaths = new Set([
  '/',
  '/about',
  '/academics',
  '/admissions',
  '/student-life',
  '/services',
  '/gallery',
  '/contact',
  '/news',
  '/uncle-teepedia',
  '/assistance',
  '/elearning',
]);

const normalise = (path: string) => (path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path);

type PageContextWithHeaders = PageContext & {
  headers?: Record<string, string | undefined> | null;
};

/** Public, indexable pages are served by Vike. Everything else falls to the app shell. */
export default function route(pageContext: PageContext) {
  const headers = (pageContext as PageContextWithHeaders).headers;
  // elearning.learnwithuncletee.org is dedicated to the public Elearning app.
  if (isElearnHostFromHeaders(headers)) return true;
  const path = normalise(pageContext.urlPathname);
  if (staticPaths.has(path)) return true;
  if (/^\/news\/[^/]+$/.test(path)) return true;
  if (path === '/elearning' || path.startsWith('/elearning/')) return true;
  return /^\/form\/[^/]+$/.test(path);
}
