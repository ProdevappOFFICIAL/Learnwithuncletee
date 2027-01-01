import { RoutePageSkeleton } from './PageSkeletons';

/**
 * Neutral shimmer skeletons used while route chunks, session data or page
 * content are loading. All bars use the global `.lw-shimmer` utilities so the
 * animation stays neutral grey (never brand green).
 */

const Bar = ({ className = '' }: { className?: string }) => (
  <div className={`lw-shimmer rounded-full ${className}`} />
);

const DarkBar = ({ className = '' }: { className?: string }) => (
  <div className={`lw-shimmer-dark rounded-full ${className}`} />
);

/** Page-level skeleton shown inside the dashboard shell while a route chunk loads. */
export const DashboardPageSkeleton = () => (
  <div className="space-y-5" role="status" aria-label="Loading page">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-2.5">
        <Bar className="h-2.5 w-28" />
        <Bar className="h-7 w-56 max-w-[70vw]" />
        <Bar className="h-3 w-72 max-w-[80vw]" />
      </div>
      <div className="flex gap-2">
        <Bar className="h-10 w-28 rounded-xl" />
        <Bar className="h-10 w-24 rounded-xl" />
      </div>
    </div>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <Bar className="h-3 w-24" />
          <Bar className="h-7 w-20" />
          <Bar className="h-2 w-full" />
        </div>
      ))}
    </div>

    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Bar className="h-5 w-40" />
          <Bar className="h-3 w-56" />
        </div>
        <Bar className="h-9 w-32 rounded-xl" />
      </div>
      <div className="space-y-4">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="flex items-center gap-3">
            <div className="lw-shimmer h-9 w-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bar className={`h-3.5 ${index % 2 ? 'w-2/3' : 'w-1/2'}`} />
              <Bar className="h-3 w-4/5" />
            </div>
            <Bar className="h-3 w-16" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

/** Sidebar shimmer used inside the boot shell skeleton. */
const SidebarSkeleton = () => (
  <aside className="relative hidden h-full w-72 shrink-0 lg:block" aria-hidden="true">
    <div className="flex h-full flex-col bg-brand-900 p-3 text-white">
      <div className="flex items-center gap-3 px-2 pb-4 pt-3">
        <div className="lw-shimmer-dark h-9 w-9 shrink-0 rounded-full" />
        <div className="space-y-2">
          <DarkBar className="h-3.5 w-32" />
          <DarkBar className="h-2.5 w-20" />
        </div>
      </div>
      <div className="lw-shimmer-dark mb-3 h-10 rounded-lg" />
      <div className="space-y-1.5">
        {Array.from({ length: 9 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-2 py-2">
            <div className="lw-shimmer-dark h-5 w-5 shrink-0 rounded-md" />
            <div
              className="lw-shimmer-dark h-3 rounded-full"
              style={{ width: `${44 + (index % 4) * 13}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center gap-3 rounded-lg p-2">
        <div className="lw-shimmer-dark h-9 w-9 shrink-0 rounded-full" />
        <div className="space-y-2">
          <DarkBar className="h-3 w-24" />
          <DarkBar className="h-2.5 w-16" />
        </div>
      </div>
    </div>
  </aside>
);

/** Full dashboard frame (sidebar + header + content) while the session resolves. */
export const DashboardShellSkeleton = ({ pathname }: { pathname?: string } = {}) => (
  <div
    className="lwu-portal-shell flex bg-cream font-sans text-ink"
    role="status"
    aria-label="Loading dashboard"
  >
    <SidebarSkeleton />
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="z-40 shrink-0 border-b border-line bg-white/95">
        <div className="flex min-h-[68px] items-center gap-3 px-4 sm:px-6">
          <div className="lw-shimmer h-10 w-10 shrink-0 rounded-lg lg:hidden" />
          <div className="min-w-0 space-y-2">
            <Bar className="h-2.5 w-24" />
            <Bar className="h-5 w-44 max-w-[46vw]" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="lw-shimmer hidden h-10 w-48 rounded-lg md:block" />
            <div className="lw-shimmer h-10 w-10 rounded-lg" />
            <div className="lw-shimmer h-10 w-10 rounded-lg" />
            <div className="lw-shimmer hidden h-10 w-32 rounded-lg sm:block" />
          </div>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-hidden px-4 pb-8 pt-4 sm:px-6 sm:py-8">
        <div className="mx-auto w-full">
          <RoutePageSkeleton pathname={pathname} />
        </div>
      </main>
    </div>
    <div className="hidden h-full w-14 shrink-0 bg-brand-900 lg:block" aria-hidden="true" />
  </div>
);

/** Public-site page fallback (header + hero/content shimmer). */
export const PublicPageSkeleton = () => (
  <div className="min-h-screen bg-cream" role="status" aria-label="Loading page">
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
        <div className="lw-shimmer h-9 w-9 shrink-0 rounded-full" />
        <Bar className="h-4 w-36" />
        <div className="ml-auto hidden items-center gap-4 md:flex">
          {[0, 1, 2, 3].map((index) => (
            <Bar key={index} className="h-3 w-16" />
          ))}
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6">
      <Bar className="h-3 w-24" />
      <Bar className="h-9 w-2/3 max-w-xl rounded-xl" />
      <Bar className="h-4 w-full max-w-2xl" />
      <Bar className="h-4 w-5/6 max-w-xl" />
      <div className="lw-shimmer mt-6 h-64 w-full rounded-3xl" />
      <div className="grid gap-4 pt-4 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="lw-shimmer h-36 rounded-2xl" />
        ))}
      </div>
    </div>
  </div>
);

/** Placeholder for the lazily loaded chat rail. */
export const ChatRailSkeleton = () => (
  <aside
    className="z-50 flex h-full w-12 shrink-0 flex-col items-center gap-2 border-l border-white/10 bg-brand-900 py-4 text-white lg:w-14"
    aria-hidden="true"
  >
    <div className="lw-shimmer-dark h-10 w-10 rounded-lg" />
    <div className="lw-shimmer-dark h-10 w-10 rounded-lg" />
  </aside>
);
