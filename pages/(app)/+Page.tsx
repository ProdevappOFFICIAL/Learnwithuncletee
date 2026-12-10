import { Suspense, lazy } from 'react';

const App = lazy(() => import('@/App').then((module) => ({ default: module.App })));

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream" aria-label="Loading portal" />}>
      <App />
    </Suspense>
  );
}
