import { faviconHref } from '@/lib/branding';

const SITE_URL = (
  import.meta.env.PUBLIC_ENV__SITE_URL ||
  import.meta.env.VITE_SITE_URL ||
  'https://www.learnwithuncletee.org'
).replace(/\/$/, '');
const organisationFor = (logoPath: string) => ({
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  '@id': `${SITE_URL}/#organization`,
  name: 'Learnwithuncletee',
  url: SITE_URL,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}${logoPath}`,
    width: 512,
    height: 512,
  },
  image: `${SITE_URL}/school.JPG`,
  description:
    'A welcoming school community focused on academic excellence, character development and student growth.',
});

const website = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: 'Learnwithuncletee',
  publisher: { '@id': `${SITE_URL}/#organization` },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/news?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

export function Head() {
  const logoPath = faviconHref();
  return (
    <>
      <link rel="icon" type="image/png" href={logoPath} />
      <link rel="apple-touch-icon" href={logoPath} />
      <meta name="theme-color" content="#0B6B3A" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Open+Sans:wght@500;600;700;800&display=swap"
        rel="stylesheet"
      />
      <meta property="og:site_name" content="Learnwithuncletee" />
      <meta property="og:locale" content="en_NG" />
      <meta name="twitter:site" content="@learnwithuncletee" />
      <meta name="twitter:creator" content="@learnwithuncletee" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([organisationFor(logoPath), website]) }}
      />
    </>
  );
}
