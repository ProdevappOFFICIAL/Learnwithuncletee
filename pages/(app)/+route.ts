import type { PageContext } from 'vike/types';
import { isElearnHostFromHeaders } from '@/elearning/hostUtils';

const prefixes = [
  '/dashboard',
  '/login',
  '/connect-desktop',
  '/examination',
  '/form',
  '/site-preview',
  '/uncle-teepedia/watch',
  '/prudy',
  '/learnwithuncletee-adminstrator',
  '/owner',
];

type PageContextWithHeaders = PageContext & {
  headers?: Record<string, string | undefined> | null;
};

/** Private app shell: React Router owns routing and auth from here. */
export default function route(pageContext: PageContext) {
  const headers = (pageContext as PageContextWithHeaders).headers;
  // The Elearn subdomain is served exclusively by the (public) Elearn page.
  if (isElearnHostFromHeaders(headers)) return false;
  const path = pageContext.urlPathname;
  // Public SSR form pages are owned by the (public) Vike page; the form
  // success screen stays in the app shell.
  if (/^\/form\/[^/]+\/?$/.test(path) && !/\/success\/?$/.test(path)) return false;
  return prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
