import type { PageContext } from 'vike/types';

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

/** Private app shell: React Router owns routing and auth from here. */
export default function route(pageContext: PageContext) {
  const path = pageContext.urlPathname;
  // Public SSR form pages are owned by the (public) Vike page; the form
  // success screen stays in the app shell.
  if (/^\/form\/[^/]+\/?$/.test(path) && !/\/success\/?$/.test(path)) return false;
  return prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
