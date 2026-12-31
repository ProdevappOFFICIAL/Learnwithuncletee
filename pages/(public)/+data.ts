import type { PageContextServer } from 'vike/types';
import { buildPublicData } from '@/seo/publicData';
import { isElearnHostFromHeaders, normaliseElearnPath } from '@/elearning/hostUtils';

export default async function data(pageContext: PageContextServer) {
  const elearnHost = isElearnHostFromHeaders(pageContext.headers);
  const requestedPath = pageContext.urlPathname || '/';
  let lookupPath = requestedPath;

  if (elearnHost) {
    // On the subdomain the public URL is the clean root path (/study, /login,
    // ...); buildPublicData/SSR seeds and SEO are keyed by /elearning paths.
    const clean = normaliseElearnPath(requestedPath);
    const suffix = clean.startsWith('/') ? clean : `/${clean}`;
    lookupPath = suffix === '/' ? '/elearning' : `/elearning${suffix}`;
  }

  const publicData = await buildPublicData(lookupPath, { elearnHost });
  return { ...publicData, pathname: requestedPath, elearnHost };
}

export type Data = Awaited<ReturnType<typeof data>>;
