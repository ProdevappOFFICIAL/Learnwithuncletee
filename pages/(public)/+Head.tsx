import { useData } from 'vike-react/useData';
import type { Data } from './+data';
import type { PublicSeo } from '@/seo/publicData';

const SITE_URL = (
  import.meta.env.PUBLIC_ENV__SITE_URL ||
  import.meta.env.VITE_SITE_URL ||
  'https://www.learnwithuncletee.org'
).replace(/\/$/, '');

export function Head() {
  const data = useData<Data>();
  const seo: PublicSeo = data?.seo ?? {
    title: 'Learnwithuncletee | Nurturing Future Leaders',
    description:
      'Academic excellence, strong character and a supportive environment for every learner at Learnwithuncletee.',
    image: `${SITE_URL}/school.JPG`,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
  };
  const image = seo.image || `${SITE_URL}/school.JPG`;
  const jsonLd = seo.jsonLd
    ? Array.isArray(seo.jsonLd)
      ? seo.jsonLd
      : [seo.jsonLd]
    : [];

  return (
    <>
      {seo.url && <link rel="canonical" href={seo.url} />}
      <meta name="robots" content={seo.robots || 'index, follow, max-image-preview:large, max-snippet:-1'} />
      <meta property="og:type" content={seo.type || 'website'} />
      {seo.url && <meta property="og:url" content={seo.url} />}
      <meta property="og:title" content={seo.title} />
      <meta property="og:description" content={seo.description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:secure_url" content={image} />
      <meta property="og:image:type" content="image/jpeg" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={`${seo.title} — Learnwithuncletee`} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={seo.title} />
      <meta name="twitter:description" content={seo.description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={`${seo.title} — Learnwithuncletee`} />
      {seo.publishedTime && <meta property="article:published_time" content={seo.publishedTime} />}
      {seo.modifiedTime && <meta property="article:modified_time" content={seo.modifiedTime} />}
      {seo.section && <meta property="article:section" content={seo.section} />}
      {jsonLd.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd.length === 1 ? jsonLd[0] : jsonLd) }}
        />
      )}
    </>
  );
}
