import type { PageContext } from 'vike/types';

const prefixes = [
  '/dashboard',
  '/login',
  '/connect-desktop',
  '/examination',
  '/form',
  '/site-preview',
  '/uncle-teepedia/watch',
];

/** Private app shell: React Router owns routing and auth from here. */
export default function route(pageContext: PageContext) {
  const path = pageContext.urlPathname;
  return prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
