import type { PageContextServer } from 'vike/types';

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

const staticPaths = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/academics', changefreq: 'monthly', priority: '0.9' },
  { path: '/admissions', changefreq: 'monthly', priority: '0.9' },
  { path: '/student-life', changefreq: 'monthly', priority: '0.7' },
  { path: '/services', changefreq: 'monthly', priority: '0.7' },
  { path: '/gallery', changefreq: 'weekly', priority: '0.6' },
  { path: '/contact', changefreq: 'yearly', priority: '0.6' },
  { path: '/news', changefreq: 'daily', priority: '0.8' },
  { path: '/uncle-teepedia', changefreq: 'weekly', priority: '0.6' },
];

type Notice = { id: string; updatedAt?: string; createdAt?: string };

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
  const articles = await newsItems();
  const urls = [
    ...staticPaths.map(
      (item) => `  <url>
    <loc>${SITE_URL}${item.path === '/' ? '' : item.path}</loc>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`,
    ),
    ...articles.map((article) => {
      const lastmod = (article.updatedAt || article.createdAt || '').slice(0, 10);
      return `  <url>
    <loc>${SITE_URL}/news/${encodeURIComponent(article.id)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`;
    }),
  ];

  pageContext.content = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
}
