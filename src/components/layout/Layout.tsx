import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { SiteTicker } from './SiteTicker';
import { Footer } from './Footer';
import { ConversionBanner } from './ConversionBanner';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { useSitePage } from '@/site/SiteContent';
import type { SitePageKey } from '@/site/defaults';

/**
 * Public pages without their own PageMetadata. Kept in one place so SSR (Vike
 * +Head) and client-side React Router navigation use the same SEO values.
 */
const PUBLIC_PAGE_KEYS: Record<string, SitePageKey> = {
  '/': 'home',
  '/about': 'about',
  '/academics': 'academics',
  '/admissions': 'admissions',
  '/student-life': 'student-life',
  '/services': 'services',
  '/gallery': 'gallery',
  '/contact': 'contact',
};

const EXPLICIT_PUBLIC_META: Record<string, { title: string; description: string }> = {
  '/assistance': {
    title: 'Learnwithuncletee Assistance — Ask anything about the school',
    description:
      'Get answers about admissions, programmes, school contact details and more, or send an enquiry and book a callback with Learnwithuncletee.',
  },
  '/uncle-teepedia': {
    title: 'UncleTeepedia Live Quiz Arena',
    description:
      'Watch Learnwithuncletee quiz championships live, follow contestants and see the leaderboard update in real time.',
  },
};

const PublicPageMetadata = ({ pageKey }: { pageKey: SitePageKey }) => {
  const page = useSitePage<any>(pageKey);
  return (
    <PageMetadata
      title={page.seoTitle || 'Learnwithuncletee'}
      description={page.seoDescription || 'Academic excellence, strong character and a supportive environment for every learner.'}
      image={page.hero?.image || '/school.JPG'}
      type="website"
      author="Learnwithuncletee"
    />
  );
};

export const Layout = ({ children, hideCta = false }: { children: ReactNode; hideCta?: boolean }) => {
  const { pathname } = useLocation();
  const normalised = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const pageKey = PUBLIC_PAGE_KEYS[normalised];
  const explicitMeta = EXPLICIT_PUBLIC_META[normalised];

  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      {pageKey && <PublicPageMetadata pageKey={pageKey} />}
      {explicitMeta && (
        <PageMetadata
          title={explicitMeta.title}
          description={explicitMeta.description}
          image="/school.JPG"
          type="website"
          author="Learnwithuncletee"
        />
      )}
      <SiteTicker />
      <Navbar />
      <main className="flex-1">{children}</main>
      {!hideCta && <ConversionBanner />}
      <Footer />
    </div>
  );
};
