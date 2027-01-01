/**
 * Route-aware neutral skeletons. The same component is used while a route
 * chunk loads and while the page's first data request resolves, so reloads do
 * not swap between unrelated skeleton layouts.
 */
const Bar = ({ className = '' }: { className?: string }) => (
  <div className={`lw-shimmer rounded-full ${className}`} />
);
const Block = ({ className = '' }: { className?: string }) => (
  <div className={`lw-shimmer rounded border border-line/60 ${className}`} />
);

const Shell = ({ children, label = 'Loading page' }: { children: React.ReactNode; label?: string }) => (
  <div className="space-y-5" role="status" aria-label={label}>
    {children}
    <span className="sr-only">Loading…</span>
  </div>
);

export const OverviewSkeleton = () => (
  <Shell label="Loading dashboard overview">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="space-y-3 rounded border border-line bg-white p-4">
          <Bar className="h-3 w-24" />
          <Bar className="h-7 w-20" />
          <Bar className="h-2 w-full" />
        </div>
      ))}
    </div>
    <div className="grid gap-4 lg:grid-cols-[1.35fr_.65fr]">
      <div className="space-y-3 rounded border border-line bg-white p-5">
        <Bar className="h-4 w-40" />
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="flex items-center gap-3">
            <div className="lw-shimmer h-9 w-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bar className={`h-3.5 ${index % 2 ? 'w-2/3' : 'w-1/2'}`} />
              <Bar className="h-3 w-4/5" />
            </div>
            <Bar className="h-3 w-14" />
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded border border-line bg-white p-5">
        <Bar className="h-4 w-32" />
        {[0, 1, 2].map((index) => (
          <div key={index} className="space-y-2 rounded border border-line p-3">
            <Bar className="h-3 w-3/4" />
            <Bar className="h-2.5 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  </Shell>
);

export const TablePageSkeleton = ({ rows = 7, filters = true }: { rows?: number; filters?: boolean }) => (
  <Shell label="Loading table">
    {filters && (
      <div className="flex flex-wrap items-center gap-2 rounded border border-line bg-white p-4">
        <Block className="h-10 min-w-[200px] flex-1" />
        <Block className="h-10 w-32" />
        <Block className="h-10 w-28" />
        <Block className="h-10 w-24" />
      </div>
    )}
    <div className="overflow-hidden rounded border border-line bg-white">
      <div className="flex items-center gap-3 border-b border-line bg-cream px-4 py-3">
        <Bar className="h-3 w-5" />
        <Bar className="h-3 w-40" />
        <Bar className="ml-auto h-3 w-20" />
      </div>
      <div className="divide-y divide-line">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-4 py-3.5">
            <div className="lw-shimmer h-9 w-9 shrink-0 rounded" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bar className={`h-3.5 ${index % 2 ? 'w-2/5' : 'w-1/3'}`} />
              <Bar className="h-2.5 w-3/5" />
            </div>
            <Bar className="hidden h-3 w-20 sm:block" />
            <Bar className="hidden h-3 w-16 md:block" />
            <Bar className="h-7 w-16 rounded" />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-line px-4 py-3">
        <Bar className="h-3 w-32" />
        <div className="flex gap-2">
          <Bar className="h-8 w-20 rounded" />
          <Bar className="h-8 w-20 rounded" />
        </div>
      </div>
    </div>
  </Shell>
);

export const CardsPageSkeleton = ({ cards = 6, columns = 'sm:grid-cols-2 xl:grid-cols-3' }: { cards?: number; columns?: string }) => (
  <Shell label="Loading cards">
    <div className="flex flex-wrap items-center gap-2 rounded border border-line bg-white p-4">
      <Block className="h-10 min-w-[200px] flex-1" />
      <Block className="h-10 w-32" />
      <Block className="h-10 w-28" />
    </div>
    <div className={`grid gap-4 ${columns}`}>
      {Array.from({ length: cards }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded border border-line bg-white">
          <Block className="h-28 w-full rounded-none border-0" />
          <div className="space-y-2.5 p-4">
            <Bar className="h-2.5 w-24" />
            <Bar className="h-4 w-4/5" />
            <Bar className="h-3 w-full" />
            <Bar className="h-3 w-2/3" />
            <div className="flex gap-2 pt-2">
              <Bar className="h-8 w-20 rounded" />
              <Bar className="h-8 w-20 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  </Shell>
);

export const ElearnListSkeleton = ({ rows = 6, filters = true }: { rows?: number; filters?: boolean }) => (
  <Shell label="Loading list">
    {filters && (
      <div className="flex flex-wrap items-center gap-2 rounded border border-line bg-white p-4">
        <Block className="h-10 min-w-[220px] flex-1" />
        <Block className="h-10 w-32" />
        <Block className="h-10 w-28" />
      </div>
    )}
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-start gap-3 rounded border border-line bg-white p-4">
          <div className="lw-shimmer h-4 w-4 shrink-0 rounded" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <Bar className="h-5 w-24 rounded" />
              <Bar className="h-5 w-20 rounded" />
              <Bar className="ml-auto h-5 w-16 rounded" />
            </div>
            <Bar className={`h-4 ${index % 2 ? 'w-11/12' : 'w-4/5'}`} />
            <Bar className="h-3 w-3/5" />
            <div className="flex gap-1.5 pt-1">
              <Bar className="h-6 w-24 rounded" />
              <Bar className="h-6 w-24 rounded" />
              <Bar className="h-6 w-20 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  </Shell>
);

export const QuestionBankSkeleton = () => (
  <Shell label="Loading questions">
    <div className="flex flex-wrap items-center gap-2 rounded border border-line bg-white p-4">
      <Block className="h-10 min-w-[220px] flex-1" />
      <Block className="h-10 w-36" />
      <Block className="h-10 w-28" />
      <Block className="h-10 w-28" />
    </div>
    <div className="space-y-3">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="rounded border border-line bg-white p-4">
          <div className="flex items-center gap-2">
            <div className="lw-shimmer h-4 w-4 rounded" />
            <Bar className="h-5 w-28 rounded" />
            <Bar className="h-3 w-32" />
            <Bar className="ml-auto h-5 w-16 rounded" />
          </div>
          <div className="mt-3 space-y-2.5">
            <Bar className={`h-4 ${index % 2 ? 'w-10/12' : 'w-11/12'}`} />
            <Bar className="h-3.5 w-3/5" />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[0, 1, 2, 3].map((option) => (
                <Bar key={option} className="h-7 w-28 rounded" />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  </Shell>
);

export const NewsAdminSkeleton = () => (
  <Shell label="Loading news manager">
    <div className="grid gap-5 lg:grid-cols-[.95fr_1.05fr]">
      <div className="space-y-4 rounded border border-line bg-white p-5">
        <Bar className="h-2.5 w-20" />
        <Bar className="h-5 w-40" />
        <Block className="h-11 w-full" />
        <div className="grid grid-cols-3 gap-3">
          <Block className="h-11" />
          <Block className="h-11" />
          <Block className="h-11" />
        </div>
        <Block className="h-20 w-full" />
        <Block className="h-44 w-full" />
        <Block className="h-24 w-full" />
        <div className="flex gap-2">
          <Bar className="h-11 flex-1 rounded" />
          <Bar className="h-11 w-28 rounded" />
        </div>
      </div>
      <div className="rounded border border-line bg-white">
        <div className="space-y-2 border-b border-line px-5 py-4">
          <Bar className="h-5 w-36" />
          <Bar className="h-3 w-24" />
        </div>
        <div className="flex flex-wrap gap-2 border-b border-line px-5 py-4">
          <Block className="h-11 w-48" />
          <Block className="h-11 w-32" />
          <Block className="h-11 w-24" />
        </div>
        <div className="divide-y divide-line">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex gap-3 px-5 py-4">
              <div className="lw-shimmer h-4 w-4 shrink-0 rounded" />
              <Block className="hidden h-16 w-20 shrink-0 sm:block" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex gap-2">
                  <Bar className="h-5 w-24 rounded" />
                  <Bar className="h-4 w-20" />
                </div>
                <Bar className="h-4 w-3/4" />
                <Bar className="h-3 w-full" />
                <div className="flex gap-2 pt-1">
                  <Bar className="h-7 w-16 rounded" />
                  <Bar className="h-7 w-16 rounded" />
                  <Bar className="h-7 w-16 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </Shell>
);

export const FormPageSkeleton = () => (
  <Shell label="Loading settings">
    <div className="max-w-3xl space-y-5">
      {[0, 1, 2].map((section) => (
        <div key={section} className="space-y-4 rounded border border-line bg-white p-5">
          <div className="space-y-2">
            <Bar className="h-4 w-40" />
            <Bar className="h-3 w-64" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Block className="h-11" />
            <Block className="h-11" />
          </div>
          <Block className="h-24 w-full" />
        </div>
      ))}
    </div>
  </Shell>
);

export const ExamRoomSkeleton = () => (
  <Shell label="Loading exam preview">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-line bg-white p-4">
      <div className="space-y-2">
        <Bar className="h-2.5 w-28" />
        <Bar className="h-5 w-56" />
        <Bar className="h-3 w-40" />
      </div>
      <div className="flex gap-2">
        <Bar className="h-11 w-28 rounded" />
        <Bar className="h-11 w-24 rounded" />
      </div>
    </div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="space-y-4 rounded border border-line bg-white p-5 sm:p-6">
        <div className="flex gap-2">
          <Bar className="h-5 w-28 rounded" />
          <Bar className="h-5 w-24 rounded" />
        </div>
        <Bar className="h-5 w-11/12" />
        <Bar className="h-5 w-3/4" />
        <div className="space-y-2.5 pt-3">
          {[0, 1, 2, 3].map((index) => (
            <Block key={index} className="h-12 w-full" />
          ))}
        </div>
        <div className="flex justify-between border-t border-line pt-4">
          <Bar className="h-10 w-24 rounded" />
          <Bar className="h-10 w-24 rounded" />
        </div>
      </div>
      <div className="space-y-4">
        <div className="space-y-3 rounded border border-line bg-white p-4">
          <Bar className="h-4 w-32" />
          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: 12 }).map((_, index) => (
              <Bar key={index} className="h-9 w-full rounded" />
            ))}
          </div>
        </div>
        <div className="space-y-2 rounded border border-line bg-white p-4">
          <Bar className="h-4 w-24" />
          <Bar className="h-3 w-full" />
          <Bar className="h-3 w-4/5" />
        </div>
      </div>
    </div>
  </Shell>
);

export const ScannerSkeleton = () => (
  <Shell label="Loading scanner">
    <div className="space-y-3 rounded border border-line bg-white p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Bar className="h-5 w-24 rounded" />
        <Bar className="h-4 w-44" />
        <Bar className="ml-auto h-8 w-20 rounded" />
      </div>
      <Bar className="h-5 w-52" />
      <Bar className="h-3 w-72" />
      <Bar className="h-2 w-full rounded" />
    </div>
    <div className="space-y-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="space-y-3 rounded border border-line bg-white p-4">
          <div className="flex items-center gap-2">
            <Bar className="h-5 w-16 rounded" />
            <Bar className="h-3 w-32" />
            <Bar className="ml-auto h-5 w-24 rounded" />
          </div>
          <Bar className={`h-4 ${index % 2 ? 'w-10/12' : 'w-11/12'}`} />
          <Bar className="h-3 w-2/3" />
        </div>
      ))}
    </div>
  </Shell>
);

export const ExamCardsSkeleton = () => (
  <Shell label="Loading exam types">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <div key={index} className="space-y-3 rounded border border-line bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="lw-shimmer h-11 w-11 rounded" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bar className="h-4 w-1/2" />
              <Bar className="h-2.5 w-1/3" />
            </div>
          </div>
          <Bar className="h-3 w-full" />
          <Bar className="h-3 w-4/5" />
          <div className="flex justify-between border-t border-line pt-3">
            <Bar className="h-3 w-20" />
            <Bar className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  </Shell>
);

/** Pick the skeleton that matches the current dashboard route. */
export const RoutePageSkeleton = ({ pathname: explicitPath }: { pathname?: string } = {}) => {
  const raw =
    explicitPath ?? (typeof window !== 'undefined' ? window.location.pathname : '');
  const path = raw.replace(/\/+$/, '') || '/';

  if (path === '/dashboard/elearn') return <OverviewSkeleton />;
  if (path.startsWith('/dashboard/elearn')) {
    if (/\/questions\/[^/]+\/[^/]+\/[^/]+\/scan$/.test(path)) return <ScannerSkeleton />;
    if (/\/questions\/[^/]+\/[^/]+\/[^/]+\/shared$/.test(path)) return <ElearnListSkeleton rows={4} />;
    if (/\/questions\/[^/]+\/[^/]+\/[^/]+\/questions$/.test(path)) return <QuestionBankSkeleton />;
    if (/\/questions\/[^/]+\/schools\/[^/]+$/.test(path)) return <ExamCardsSkeleton />;
    if (/\/questions\/[^/]+\/[^/]+\/[^/]+$/.test(path)) return <CardsPageSkeleton cards={2} columns="md:grid-cols-2" />;
    if (/\/questions(\/|$)/.test(path)) return <ExamCardsSkeleton />;
    if (path.endsWith('/news')) return <NewsAdminSkeleton />;
    if (path.endsWith('/settings')) return <FormPageSkeleton />;
    if (/\/(admins|members|students|attempts|leaderboard|topics|qa|practice-sets)$/.test(path)) {
      return <TablePageSkeleton rows={6} />;
    }
    if (/\/(subjects|lessons|videos)$/.test(path)) return <CardsPageSkeleton cards={6} />;
    return <ElearnListSkeleton />;
  }

  if (path.startsWith('/dashboard')) {
    if (/\/courses\/preview$/.test(path)) return <ExamRoomSkeleton />;
    if (/\/courses\/questions$/.test(path)) return <QuestionBankSkeleton />;
    if (/\/courses$/.test(path)) return <ElearnListSkeleton rows={5} />;
    if (path.endsWith('/enquiries')) return <TablePageSkeleton rows={6} />;
    if (/\/dashboard\/(student|teacher)$/.test(path)) return <OverviewSkeleton />;
    if (/\/dashboard\/admin(\/|$)/.test(path) && /^\/dashboard\/admin$/.test(path)) return <OverviewSkeleton />;
    if (/\/(settings|customization|profile|security)$/.test(path)) return <FormPageSkeleton />;
    if (/\/(exams|subjects|question-bank)(\/|$)/.test(path)) return <ExamCardsSkeleton />;
    if (/\/(fees|finance|students|teachers|members|admissions|attendance|results|assignments|materials|news|website|audit-log|sessions|deployments|combinations)/.test(path)) {
      return <TablePageSkeleton rows={6} />;
    }
    return <TablePageSkeleton rows={5} />;
  }

  return <TablePageSkeleton rows={5} />;
};
