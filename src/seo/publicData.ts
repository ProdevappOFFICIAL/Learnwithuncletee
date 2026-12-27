import { siteDefaults, type SitePageKey } from '@/site/defaults';
import { siteLogoSrc } from '@/lib/branding';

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

export type PublicSiteStatus = {
  shutdown: boolean;
  preset: 'NONE' | 'NOT_FOUND' | 'OVERLOADED' | 'DOMAIN_EXPIRED' | 'HOSTING_SUSPENDED' | 'CUSTOM';
  title: string;
  message: string;
  statusCode: number;
};

export type PublicPageData = {
  pathname: string;
  seo: PublicSeo;
  seeds: PublicSeed[];
  siteStatus?: PublicSiteStatus;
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
  pathname === '/assistance' ||
  /^\/news\/[^/]+\/?$/.test(pathname) ||
  /^\/form\/[^/]+\/?$/.test(pathname);

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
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

const absoluteUrl = (value?: string | null, fallback = '/school.JPG') => {
  const raw = String(value || fallback || '/school.JPG').trim() || '/school.JPG';
  if (/^(https?:|data:)/i.test(raw)) return raw;
  return `${SITE_URL}${raw.startsWith('/') ? raw : `/${raw}`}`;
};

/** Crawler-friendly 1200x630 JPEG URL served through the API OG image proxy. */
const ogImage = (value?: string | null, fallback = '/school.JPG') =>
  `${API_URL}/og/image?src=${encodeURIComponent(absoluteUrl(value, fallback))}`;

const heroImageOf = (key: SitePageKey | undefined, content?: any) => {
  const defaults = key ? (siteDefaults[key] as any) : null;
  return (
    content?.hero?.image ||
    content?.hero?.slides?.[0]?.image ||
    content?.banner?.image ||
    content?.seoImage ||
    defaults?.hero?.image ||
    defaults?.hero?.slides?.[0]?.image ||
    defaults?.banner?.image ||
    defaults?.welcome?.image ||
    '/school.JPG'
  ) as string;
};

const titleWithSite = (title: string) => {
  const clean = title.trim();
  return /learnwithuncletee/i.test(clean) ? clean : `${clean} | Learnwithuncletee`;
};

/** Plain-text excerpt from markdown body — used when an article has no description. */
const excerptFromMarkdown = (value: unknown, max = 160) => {
  const text = String(value ?? '')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

const defaultSeoFor = (key?: SitePageKey): PublicSeo => {
  const fallback = key ? (siteDefaults[key] as any) : null;
  return {
    title: titleWithSite(fallback?.seoTitle || 'Learnwithuncletee'),
    description:
      fallback?.seoDescription ||
      'Academic excellence, strong character and a supportive environment for every learner.',
    image: ogImage(heroImageOf(key)),
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
  };
};

export async function buildPublicData(urlOriginal: string): Promise<PublicPageData> {
  const pathname = normalisePath(urlOriginal);
  const siteStatusPayload = await getJson<{ data?: any }>('/site-status');
  const siteStatus: PublicSiteStatus = {
    shutdown: Boolean(siteStatusPayload?.data?.shutdown),
    preset: (['NONE', 'NOT_FOUND', 'OVERLOADED', 'DOMAIN_EXPIRED', 'HOSTING_SUSPENDED', 'CUSTOM'].includes(
      String(siteStatusPayload?.data?.preset ?? ''),
    )
      ? String(siteStatusPayload?.data?.preset)
      : 'NONE') as PublicSiteStatus['preset'],
    title: String(siteStatusPayload?.data?.title ?? ''),
    message: String(siteStatusPayload?.data?.message ?? ''),
    statusCode: Number(siteStatusPayload?.data?.statusCode) || 503,
  };
  if (siteStatus.shutdown) {
    const title = siteStatus.title || 'Website unavailable';
    return {
      pathname,
      siteStatus,
      seo: {
        title: `${siteStatus.statusCode} — ${title} | Learnwithuncletee`,
        description: siteStatus.message || 'The website is temporarily unavailable. Please try again later.',
        type: 'website',
        robots: 'noindex, nofollow',
      },
      seeds: [],
    };
  }
  const key =
    pageKeyByPath[pathname] ?? (pathname.startsWith('/news/') ? ('news' as SitePageKey) : undefined);
  const fallback = defaultSeoFor(key);

  type SiteContentEnvelope = {
    data?: { pageKey?: string; content?: any; publishedAt?: string | null };
  };
  type ListEnvelope = { data?: any[] };
  const [
    pagePayload,
    globalPayload,
    testimonialsPayload,
    galleryPayload,
    leadershipPayload,
    studentUnionPayload,
  ] = await Promise.all([
    key ? getJson<SiteContentEnvelope>(`/site-content/${key}`) : Promise.resolve(null),
    getJson<SiteContentEnvelope>('/site-content/global'),
    getJson<ListEnvelope>('/site-content/testimonials'),
    getJson<ListEnvelope>('/site-content/gallery'),
    getJson<ListEnvelope>('/site-content/leadership'),
    pathname === '/'
      ? getJson<ListEnvelope>('/site-content/student-union')
      : Promise.resolve(null),
  ]);

  // The API wraps every response in `{ success, data }`. React Query hooks
  // expect the unwrapped `data` payload (e.g. `{ pageKey, content }` for site
  // pages, arrays for testimonials/gallery/leadership) — seed exactly that so
  // SSR and the browser use published content instead of bundled defaults.
  const pageData = pagePayload?.data ?? null;
  const globalData = globalPayload?.data ?? null;
  const testimonialsData = testimonialsPayload?.data;
  const galleryData = galleryPayload?.data;
  const leadershipData = leadershipPayload?.data;
  const studentUnionData = studentUnionPayload?.data;

  const pageDefaults = key ? ({ ...(siteDefaults[key] as any) } as any) : {};
  const merged = pageData?.content ? { ...pageDefaults, ...(pageData.content ?? {}) } : pageDefaults;
  const pageHero = heroImageOf(key, pageData?.content ?? pageDefaults);

  let seo: PublicSeo = {
    ...fallback,
    title: titleWithSite(merged.seoTitle || fallback.title),
    description: merged.seoDescription || fallback.description,
    image: ogImage(pageHero),
    url: `${SITE_URL}${pathname === '/' ? '' : pathname}`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: titleWithSite(merged.seoTitle || fallback.title),
      description: merged.seoDescription || fallback.description,
      url: `${SITE_URL}${pathname === '/' ? '' : pathname}`,
      primaryImageOfPage: { '@type': 'ImageObject', url: absoluteUrl(pageHero) },
      inLanguage: 'en-NG',
    },
  };

  const seeds: PublicSeed[] = [];
  if (key && pageData) seeds.push({ key: ['site-content', key], value: pageData });
  if (globalData) seeds.push({ key: ['site-content', 'global'], value: globalData });
  if (Array.isArray(testimonialsData)) seeds.push({ key: ['site-testimonials'], value: testimonialsData });
  if (Array.isArray(galleryData)) seeds.push({ key: ['site-gallery'], value: galleryData });
  if (Array.isArray(leadershipData)) seeds.push({ key: ['site-leadership'], value: leadershipData });
  if (Array.isArray(studentUnionData)) seeds.push({ key: ['site-student-union'], value: studentUnionData });

  if (pathname === '/') {
    const homeNews = await getJson<{ data?: any[] }>('/public-notices?limit=3');
    if (homeNews) seeds.push({ key: ['home-news', 3], value: homeNews.data ?? [] });
  }

  if (pathname === '/news') {
    const news = await getJson<{ data?: any[]; meta?: any }>('/public-notices?page=1&limit=9');
    if (news) {
      const items = news.data ?? [];
      seeds.push({
        key: ['public-news', 'All', '', 1, 9],
        value: { data: items, meta: news.meta },
      });
      seo = {
        ...seo,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: seo.title,
            description: seo.description,
            url: `${SITE_URL}/news`,
            inLanguage: 'en-NG',
            isPartOf: { '@type': 'WebSite', name: 'Learnwithuncletee', url: SITE_URL },
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: items.slice(0, 10).map((item: any, index: number) => ({
                '@type': 'ListItem',
                position: index + 1,
                url: `${SITE_URL}/news/${encodeURIComponent(item.id)}`,
                name: item.title,
                ...(item.coverUrl ? { image: absoluteUrl(item.coverUrl) } : {}),
              })),
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'News & Events', item: `${SITE_URL}/news` },
            ],
          },
        ],
      };
    }
  }

  const newsMatch = pathname.match(/^\/news\/([^/]+)$/);
  if (newsMatch) {
    const id = newsMatch[1];
    const article = await getJson<{ data?: any }>(`/public-notices/${encodeURIComponent(id)}`);
    if (article?.data) {
      const item = article.data;
      const articleImage = item.coverUrl || pageHero;
      const articleUrl = `${SITE_URL}${pathname}`;
      const articleDescription =
        item.description || excerptFromMarkdown(item.body) || fallback.description;
      seo = {
        ...seo,
        title: titleWithSite(item.title || 'News'),
        description: articleDescription,
        image: ogImage(articleImage),
        url: articleUrl,
        type: 'article',
        publishedTime: item.createdAt,
        modifiedTime: item.updatedAt || item.createdAt,
        section: item.category,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            headline: item.title,
            description: articleDescription,
            image: [
              {
                '@type': 'ImageObject',
                url: absoluteUrl(articleImage),
                caption: item.title,
              },
            ],
            thumbnailUrl: absoluteUrl(articleImage),
            datePublished: item.createdAt,
            dateModified: item.updatedAt || item.createdAt,
            author: [{ '@type': 'Organization', name: 'Learnwithuncletee', url: SITE_URL }],
            publisher: {
              '@type': 'Organization',
              name: 'Learnwithuncletee',
              url: SITE_URL,
              logo: {
                '@type': 'ImageObject',
                url: `${SITE_URL}${siteLogoSrc()}`,
                width: 512,
                height: 512,
              },
            },
            mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl },
            url: articleUrl,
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

  const formMatch = pathname.match(/^\/form\/([^/]+)$/);
  if (formMatch) {
    const formId = formMatch[1];
    const payload = await getJson<{ data?: any }>(`/forms/public/${encodeURIComponent(formId)}`);
    const form = payload?.data;
    if (form) {
      const cover = form.coverUrl || '/school.JPG';
      const description =
        form.description ||
        `Fill and submit ${form.title || 'this school form'} — ${siteDefaults.global?.siteName ?? 'Learnwithuncletee'}.`;
      seo = {
        ...seo,
        title: titleWithSite(form.title || 'Form'),
        description,
        image: ogImage(cover),
        url: `${SITE_URL}${pathname}`,
        type: 'article',
        robots: 'noindex, follow',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: form.title,
            description,
            image: [absoluteUrl(cover)],
            url: `${SITE_URL}${pathname}`,
            inLanguage: 'en-NG',
            isAccessibleForFree: Number(form.amountKobo ?? 0) <= 0,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: form.title, item: `${SITE_URL}${pathname}` },
            ],
          },
        ],
      };
      seeds.push({ key: ['public-form', formId], value: { data: form } });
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

  if (pathname === '/assistance') {
    seo = {
      ...seo,
      title: titleWithSite('Learnwithuncletee Assistance — Ask anything about the school'),
      description:
        'Get answers about admissions, programmes, school contact details and more, or send an enquiry and book a callback with Learnwithuncletee.',
      url: `${SITE_URL}/assistance`,
    };
  }

  return { pathname, seo, seeds, siteStatus };
}

export { SITE_URL };
