import type { PageContext } from 'vike/types';

export default function description(pageContext: PageContext) {
  const data = pageContext.data as { seo?: { description?: string } } | undefined;
  return (
    data?.seo?.description ||
    'Academic excellence, strong character and a supportive environment for every learner at Learnwithuncletee.'
  );
}
