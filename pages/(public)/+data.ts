import type { PageContextServer } from 'vike/types';
import { buildPublicData } from '@/seo/publicData';

export default async function data(pageContext: PageContextServer) {
  return buildPublicData(pageContext.urlOriginal);
}

export type Data = Awaited<ReturnType<typeof data>>;
