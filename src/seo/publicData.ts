import { siteDefaults, type SitePageKey } from '@/site/defaults';

export type PublicSeo = {
  title: string;
  description: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article';
  robots?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  jsonLd?: object | object[];
};

export type PublicSeed = { key: unknown[]; value: unknown };

export type PublicPageData = {
  pathname: string;
  seo: PublicSeo;
  seeds: PublicSeed[];
};

const SITE_URL = (
  process.env.SITE_URL ||
  process.env.PUBLIC_ENV__SITE_URL ||
  'https://www.learnwithuncletee.org'
).replace(/\/$/, '');

const API_URL = (() => {
  const isProduction = process.env.NODE_ENV === 'production';
  const fallback = isProduction
    ? 'https://blog.learnwithuncletee.org/api'
    : 'http://localhost:4000/api';
  const configured =
    process.env.API_URL ||
    process.env.SEO_API_URL ||
    process.env.PUBLIC_ENV__API_URL ||
    process.env.VITE_API_URL;
  const raw =
    configured && !(isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(configured))
      ? configured
      : fallback;
  if (/^https?:\/\//i.test(raw)) return raw.replace(/\/$/, '');
  const origin = isProduction ? 'https://blog.learnwithuncletee.org' : 'http://localhost:4000';
  if (raw.startsWith('/')) return `${origin}${raw}`;
  return `${origin}/${raw}`;
})();

const pageKeyByPath: Record<string, SitePageKey> = {
  '/': 'home',
  '/about': 'about',
  '/academics': 'academics',
  '/admissions': 'admissions',
  '/student-life': 'student-life',
  '/services': 'services',
  '/gallery': 'gallery',
  '/contact': 'contact',
  '/news': 'news',
};

export const isPublicPath = (pathname: string) =>
  pathname === '/' ||
  Boolean(pageKeyByPath[pathname]) ||
  pathname === '/uncle-teepedia' ||
  /^\/news\/[^/]+\/?$/.test(pathname);

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

const normalisePath = (value: string) => {
  if (!value) return '/';
  let raw = value;
  if (/^https?:\/\//i.test(raw)) {
    try {
      raw = new URL(raw).pathname;
    } catch {
      /* use the raw value and let the rest of the pipeline deal with it */
    }
  }
  const path = raw.split('?')[0].split('#')[0];
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1);
  return path;
};

const absoluteUrl = (value?: string | null) => {
  const raw = value || '/school.JPG';
  if (/^(https?:|data:)/i.test(raw)) return raw;
  return `${SITE_URL}${raw.startsWith('/') ? raw : `/${raw}`}`;
};

const titleWithSite = (title: string) => {
  const clean = title.trim();
  return /learnwithuncletee/i.test(clean) ? clean : `${clean} | Learnwithuncletee`;
};

const defaultSeoFor = (key?: SitePageKey): PublicSeo => {
  const fallback = key ? (siteDefaults[key] as any) : null;
  return {
    title: titleWithSite(fallback?.seoTitle || 'Learnwithuncletee'),
    description:
      fallback?.seoDescription ||
      'Academic excellence, strong character and a supportive environment for every learner.',
    image: absoluteUrl('/school.JPG'),
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
  };
};export async function buildPublicData(urlOriginal: string): Promise<PublicPageData> {
  const pathname = normalisePath(urlOriginal);
  const key =
    pageKeyByPath[pathname] ?? (pathname.startsWith('/news/') ? ('news' as SitePageKey) : undefined);
  const fallback = defaultSeoFor(key);

  const [pageContent, globalContent, testimonials, gallery, leadership] = await Promise.all([
    key ? getJson<{ content?: any }>(`/site-content/${key}`) : Promise.resolve(null),
    getJson<{ content?: any }>('/site-content/global'),
    getJson<any[]>('/site-content/testimonials'),
    getJson<any[]>('/site-content/gallery'),
    getJson<any[]>('/site-content/leadership'),
  ]);

  const pageData = pageContent?.content ? siteDefaults[key!] : undefined;
  const merged = pageData ? { ...(siteDefaults[key!] as any), ...(pageContent?.content ?? {}) } : {};

  let seo = {
    ...fallback,
    title: titleWithSite(merged.seoTitle || fallback.title),
    description: merged.seoDescription || fallback.description,
    url: `${SITE_URL}${pathname === '/' ? '' : pathname}`,
  };

  const seeds: PublicSeed[] = [];
  if (key && pageContent) seeds.push({ key: ['site-content', key], value: pageContent });
  if (globalContent) seeds.push({ key: ['site-content', 'global'], value: globalContent });
  if (testimonials) seeds.push({ key: ['site-testimonials'], value: testimonials });
  if (gallery) seeds.push({ key: ['site-gallery'], value: gallery });
  if (leadership) seeds.push({ key: ['site-leadership'], value: leadership });

  if (pathname === '/') {
    const homeNews = await getJson<{ data?: any[] }>('/public-notices?limit=3');
    if (homeNews) seeds.push({ key: ['home-news', 3], value: homeNews.data ?? [] });
  }

  if (pathname === '/news') {
    const news = await getJson<{ data?: any[]; meta?: any }>('/public-notices?page=1&limit=9');
    if (news) {
      seeds.push({
        key: ['public-news', 'All', '', 1, 9],
        value: { data: news.data ?? [], meta: news.meta },
      });
    }
  }

  const newsMatch = pathname.match(/^\/news\/([^/]+)$/);
  if (newsMatch) {
    const id = newsMatch[1];
    const article = await getJson<{ data?: any }>(`/public-notices/${encodeURIComponent(id)}`);
    if (article?.data) {
      const item = article.data;
      seo = {
        ...seo,
        title: titleWithSite(item.title || 'News'),
        description: item.description || fallback.description,
        image: absoluteUrl(item.coverUrl || '/school.JPG'),
        type: 'article',
        publishedTime: item.createdAt,
        modifiedTime: item.updatedAt || item.createdAt,
        section: item.category,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            headline: item.title,
            description: item.description || fallback.description,
            image: [absoluteUrl(item.coverUrl || '/school.JPG')],
            datePublished: item.createdAt,
            dateModified: item.updatedAt || item.createdAt,
            author: [{ '@type': 'Organization', name: 'Learnwithuncletee', url: SITE_URL }],
            publisher: {
              '@type': 'Organization',
              name: 'Learnwithuncletee',
              logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
            },
            url: `${SITE_URL}${pathname}`,
            articleSection: item.category,
            inLanguage: 'en-NG',
            isAccessibleForFree: true,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'News', item: `${SITE_URL}/news` },
              { '@type': 'ListItem', position: 3, name: item.title, item: `${SITE_URL}${pathname}` },
            ],
          },
        ],
      };
      seeds.push({ key: ['public-notice', id], value: { data: item } });
    }
  }

  if (pathname === '/uncle-teepedia') {
    seo = {
      ...seo,
      title: titleWithSite('UncleTeepedia Live Quiz Arena'),
      description:
        'Watch Learnwithuncletee quiz championships live, follow contestants and see the leaderboard update in real time.',
    };
  }

  return { pathname, seo, seeds };
}

export { SITE_URL };
