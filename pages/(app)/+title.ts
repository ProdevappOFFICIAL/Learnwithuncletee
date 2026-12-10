import type { PageContext } from 'vike/types';
import {
  loginPageTitle,
  parseLoginRole,
  resolveProtectedPageMeta,
  withSiteName,
} from '@/routes/pageMeta';

/**
 * Server-rendered titles for the private app shell. The same map drives the
 * client-side DashboardLayout, so crawlers and users see the same title.
 */
export default function title(pageContext: PageContext) {
  const pathname = pageContext.urlPathname;

  if (pathname === '/login') {
    const url = new URL(pageContext.urlOriginal, 'http://localhost');
    const role = parseLoginRole(url.searchParams.get('role')) ?? 'STUDENT';
    return withSiteName(loginPageTitle('login', role));
  }

  const meta = resolveProtectedPageMeta(pathname);
  return meta ? withSiteName(meta.title) : 'Portal | Learnwithuncletee';
}
