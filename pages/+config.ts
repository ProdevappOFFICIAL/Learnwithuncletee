import type { Config } from 'vike/types';
import vikeReact from 'vike-react/config';

export default {
  extends: [vikeReact],
  title: 'Learnwithuncletee | Nurturing Future Leaders',
  description:
    'Academic excellence, strong character and a supportive environment for every learner at Learnwithuncletee.',
  image: '/school.JPG',
  lang: 'en',
  ssr: true,
  prerender: false,
  server: true,
  // The private app shell owns routing with React Router, and public pages use
  // React Router for in-page links. Vike client routing would fight both.
  clientRouting: false,
} satisfies Config;
