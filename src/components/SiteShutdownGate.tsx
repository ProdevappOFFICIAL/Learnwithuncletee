import { useEffect, useState, type ReactNode } from 'react';
import { SiteClosedPage } from '@/components/ui/SiteClosedPage';
import { fetchPublicSiteStatus, type SiteStatus } from '@/lib/siteStatus';

const OWNER_PATHS = ['/prudy', '/owner'];
const isOwnerPath = (pathname: string) =>
  OWNER_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/**
 * Client-side guard for the private app shell. The public SSR pages check the
 * same status server-side; this covers open SPA tabs and owner-only routes.
 */
export const SiteShutdownGate = ({ children }: { children: ReactNode }) => {
  const [status, setStatus] = useState<SiteStatus | null>(null);

  useEffect(() => {
    let active = true;
    const check = async () => {
      const next = await fetchPublicSiteStatus();
      if (active) setStatus(next);
    };
    void check();
    const timer = window.setInterval(() => {
      void check();
    }, 15_000);
    const onShutdown = () => {
      void check();
    };
    window.addEventListener('lwu:site-shutdown', onShutdown);
    window.addEventListener('focus', onShutdown);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('lwu:site-shutdown', onShutdown);
      window.removeEventListener('focus', onShutdown);
    };
  }, []);

  if (!status) {
    return <div className="min-h-screen bg-cream" aria-label="Loading portal" />;
  }

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  if (status.shutdown && !isOwnerPath(pathname)) {
    return <SiteClosedPage status={status} />;
  }

  return <>{children}</>;
};
