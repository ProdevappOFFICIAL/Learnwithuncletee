import type { PageContext } from 'vike/types';

export default function title(pageContext: PageContext) {
  const data = pageContext.data as { seo?: { title?: string } } | undefined;
  return data?.seo?.title || 'Learnwithuncletee | Nurturing Future Leaders';
}
