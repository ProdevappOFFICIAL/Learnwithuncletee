import type { Config } from 'vike/types';

export default {
  ssr: true,
  prerender: false,
  // Route functions can't use Vercel ISR, so cache the SSR response at the CDN
  // instead. Content editors see changes within two minutes.
  headersResponse: {
    'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
  },
} satisfies Config;
