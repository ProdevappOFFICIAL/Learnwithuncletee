import type { Config } from 'vike/types';

export default {
  ssr: false,
  prerender: false,
  title: 'Portal | Learnwithuncletee',
  description: 'Sign in to the Learnwithuncletee school portal.',
  headersResponse: {
    'Cache-Control': 'private, no-store',
  },
} satisfies Config;
