import { useEffect, useState, type ReactNode } from 'react';
import { SiteClosedPage } from '@/components/ui/SiteClosedPage';
import { fetchPublicSiteStatus, type SiteStatus } from '@/lib/siteStatus';

const OWNER_PATHS = ['/prudy', '/owner'];
const isOwnerPath = (pathname: string) =>
  OWNER_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/**
 * Client-side guard for the private app shell. The public SSR pages check the
 * same status server-side on every reload; this checks once when the app boots
 * (page load / reload) and does not poll in real time or react to focus/events.
 */
export const SiteShutdownGate = ({ children }: { children: ReactNode }) => {
  const [status, setStatus] = useState<SiteStatus | null>(null);

  useEffect(() => {
    let active = true;
    void fetchPublicSiteStatus().then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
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
