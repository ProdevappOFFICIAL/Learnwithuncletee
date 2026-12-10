import type { Config } from 'vike/types';

export default {
  ssr: true,
  title: 'Page not found | Learnwithuncletee',
  description: 'The page you are looking for has moved or no longer exists.',
  headersResponse: {
    'Cache-Control': 'no-store',
  },
} satisfies Config;
