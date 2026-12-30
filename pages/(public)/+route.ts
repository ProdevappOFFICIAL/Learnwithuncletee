import type { PageContext } from 'vike/types';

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

/** Public, indexable pages are served by Vike. Everything else falls to the app shell. */
export default function route(pageContext: PageContext) {
  const path = normalise(pageContext.urlPathname);
  if (staticPaths.has(path)) return true;
  if (/^\/news\/[^/]+$/.test(path)) return true;
  if (path === '/elearning' || path.startsWith('/elearning/')) return true;
  return /^\/form\/[^/]+$/.test(path);
}
