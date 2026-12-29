import { Suspense, lazy } from 'react';
import { DashboardShellSkeleton } from '@/components/ui/Skeletons';

const App = lazy(() => import('@/App').then((module) => ({ default: module.App })));

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-cream" aria-label="Loading portal">
          <DashboardShellSkeleton />
        </div>
      }
    >
      <App />
    </Suspense>
  );
}
