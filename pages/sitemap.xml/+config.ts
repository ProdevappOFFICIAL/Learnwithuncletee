import type { Config } from 'vike/types';

export default {
  route: '/sitemap.xml',
  ssr: true,
  prerender: false,
  headersResponse: {
    'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
    'Content-Type': 'application/xml; charset=utf-8',
  },
} satisfies Config;
