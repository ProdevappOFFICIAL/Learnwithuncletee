import { Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { router } from './routes';
import { AuthProvider } from './context/AuthContext';
import { queryClient } from './lib/queryClient';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import { SiteShutdownGate } from './components/SiteShutdownGate';
import { DashboardShellSkeleton, PublicPageSkeleton } from './components/ui/Skeletons';

const RouteBootFallback = () => {
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  if (pathname.startsWith('/dashboard') && !pathname.startsWith('/dashboard/elearn/login')) {
    return <DashboardShellSkeleton pathname={pathname} />;
  }
  return <PublicPageSkeleton />;
};

export const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <SiteShutdownGate>
              <Suspense fallback={<RouteBootFallback />}>
                <RouterProvider router={router} />
              </Suspense>
            </SiteShutdownGate>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};
