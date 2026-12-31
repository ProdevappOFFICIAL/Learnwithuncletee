import type { PageContextServer } from 'vike/types';
import { siteDefaults } from '@/site/defaults';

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

const normaliseElearnApiUrl = (value: string): string => {
  const cleaned = value.trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  try {
    const url = new URL(cleaned);
    const path = url.pathname.replace(/\/+$/, '');
    if (!path || path === '/') url.pathname = '/api';
    else if (!/\/api$/i.test(path)) url.pathname = `${path}/api`;
    return url.toString().replace(/\/$/, '');
  } catch {
    return /\/api$/i.test(cleaned) ? cleaned : `${cleaned}/api`;
  }
};

const ELEARN_API_URL = (() => {
  const configured = normaliseElearnApiUrl(
    process.env.ELEARN_API_URL ||
      process.env.PUBLIC_ENV__ELEARN_API_URL ||
      process.env.VITE_ELEARN_API_URL ||
      '',
  );
  const fallback = process.env.NODE_ENV === 'production' ? '' : 'http://localhost:4100/api';
  return configured || fallback;
})();

type ElearnSitemap = {
  subjects: Array<{ slug: string; updatedAt?: string }>;
  lessons: Array<{ slug: string; updatedAt?: string }>;
  videos: Array<{ slug: string; updatedAt?: string }>;
  articles: Array<{ slug: string; updatedAt?: string }>;
};

async function elearnSitemapItems(): Promise<ElearnSitemap> {
  const empty: ElearnSitemap = { subjects: [], lessons: [], videos: [], articles: [] };
  if (!ELEARN_API_URL) return empty;
  try {
    const response = await fetch(`${ELEARN_API_URL}/public/elearn/sitemap`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return empty;
    const payload = (await response.json()) as { data?: Partial<ElearnSitemap> };
    const data = payload?.data ?? {};
    return {
      subjects: Array.isArray(data.subjects) ? data.subjects : [],
      lessons: Array.isArray(data.lessons) ? data.lessons : [],
      videos: Array.isArray(data.videos) ? data.videos : [],
      articles: Array.isArray(data.articles) ? data.articles : [],
    };
  } catch {
    return empty;
  }
}

const staticPaths = [
  { path: '/', key: 'home', changefreq: 'weekly', priority: '1.0' },
  { path: '/about', key: 'about', changefreq: 'monthly', priority: '0.8' },
  { path: '/academics', key: 'academics', changefreq: 'monthly', priority: '0.9' },
  { path: '/admissions', key: 'admissions', changefreq: 'monthly', priority: '0.9' },
  { path: '/student-life', key: 'student-life', changefreq: 'monthly', priority: '0.7' },
  { path: '/services', key: 'services', changefreq: 'monthly', priority: '0.7' },
  { path: '/gallery', key: 'gallery', changefreq: 'weekly', priority: '0.6' },
  { path: '/contact', key: 'contact', changefreq: 'yearly', priority: '0.6' },
  { path: '/news', key: 'news', changefreq: 'daily', priority: '0.8' },
  { path: '/uncle-teepedia', key: '', changefreq: 'weekly', priority: '0.6' },
  { path: '/assistance', key: '', changefreq: 'monthly', priority: '0.6' },
  { path: '/elearning', key: '', changefreq: 'weekly', priority: '0.8' },
  { path: '/elearning/study', key: '', changefreq: 'weekly', priority: '0.7' },
  { path: '/elearning/videos', key: '', changefreq: 'weekly', priority: '0.7' },
  { path: '/elearning/practice', key: '', changefreq: 'weekly', priority: '0.7' },
  { path: '/elearning/past-questions', key: '', changefreq: 'weekly', priority: '0.7' },
  { path: '/elearning/questions', key: '', changefreq: 'weekly', priority: '0.6' },
  { path: '/elearning/leaderboard', key: '', changefreq: 'weekly', priority: '0.5' },
  { path: '/elearning/news', key: '', changefreq: 'weekly', priority: '0.6' },
];

type Notice = {
  id: string;
  slug?: string | null;
  title?: string;
  description?: string | null;
  coverUrl?: string | null;
  updatedAt?: string;
  createdAt?: string;
};

const absImage = (value?: string | null) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${SITE_URL}${raw.startsWith('/') ? raw : `/${raw}`}`;
};

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

async function siteHeroImage(key: string) {
  if (!key) return absImage('/school.JPG');
  let published: any = null;
  try {
    const response = await fetch(`${API_URL}/site-content/${encodeURIComponent(key)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (response.ok) {
      const payload = (await response.json()) as { data?: { content?: any } };
      published = payload?.data?.content ?? null;
    }
  } catch {
    /* fall back to bundled defaults */
  }
  const defaults = (siteDefaults as any)?.[key] ?? {};
  const image =
    published?.hero?.image ||
    published?.hero?.slides?.[0]?.image ||
    published?.banner?.image ||
    published?.seoImage ||
    defaults?.hero?.image ||
    defaults?.hero?.slides?.[0]?.image ||
    defaults?.banner?.image ||
    defaults?.welcome?.image ||
    '/school.JPG';
  return absImage(image);
}

async function newsItems(): Promise<Notice[]> {
  const items: Notice[] = [];
  try {
    for (let page = 1; page <= 10; page += 1) {
      const response = await fetch(`${API_URL}/public-notices?page=${page}&limit=100`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) break;
      const payload = (await response.json()) as { data?: Notice[]; meta?: { page?: number; limit?: number; total?: number } };
      const rows = payload.data ?? [];
      items.push(...rows);
      const total = Number(payload.meta?.total ?? 0);
      if (rows.length < 100 || items.length >= total) break;
    }
  } catch {
    /* static sitemap still works if the API is temporarily unavailable */
  }
  return items;
}

export async function onRenderHtml(pageContext: PageContextServer) {
  const [articles, staticImages, elearn] = await Promise.all([
    newsItems(),
    Promise.all(staticPaths.map((item) => siteHeroImage(item.key))),
    elearnSitemapItems(),
  ]);
  const imageTag = (image: string, title?: string, caption?: string | null) =>
    image
      ? `\n    <image:image>\n      <image:loc>${escapeXml(image)}</image:loc>${
          title ? `\n      <image:title>${escapeXml(title)}</image:title>` : ''
        }${caption ? `\n      <image:caption>${escapeXml(caption)}</image:caption>` : ''}\n    </image:image>`
      : '';
  const urls = [
    ...staticPaths.map(
      (item, index) => `  <url>
    <loc>${SITE_URL}${item.path === '/' ? '' : item.path}</loc>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>${imageTag(staticImages[index], 'Learnwithuncletee')}
  </url>`,
    ),
    ...articles.map((article) => {
      const lastmod = (article.updatedAt || article.createdAt || '').slice(0, 10);
      const image = absImage(article.coverUrl);
      return `  <url>
    <loc>${SITE_URL}/news/${encodeURIComponent(article.slug || article.id)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>${imageTag(image, article.title, article.description)}
  </url>`;
    }),
    ...[
      ...elearn.subjects.map((item) => ({ path: `/elearning/study/${encodeURIComponent(item.slug)}`, updatedAt: item.updatedAt, priority: '0.7' })),
      ...elearn.lessons.map((item) => ({ path: `/elearning/lessons/${encodeURIComponent(item.slug)}`, updatedAt: item.updatedAt, priority: '0.7' })),
      ...elearn.videos.map((item) => ({ path: `/elearning/videos/${encodeURIComponent(item.slug)}`, updatedAt: item.updatedAt, priority: '0.6' })),
      ...elearn.articles.map((item) => ({ path: `/elearning/news/${encodeURIComponent(item.slug)}`, updatedAt: item.updatedAt, priority: '0.6' })),
    ].map((item) => {
      const lastmod = (item.updatedAt || '').slice(0, 10);
      return `  <url>\n    <loc>${SITE_URL}${item.path}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n    <changefreq>weekly</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`;
    }),
  ];

  pageContext.content = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>`;
}
