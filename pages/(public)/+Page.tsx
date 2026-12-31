import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, StaticRouter } from 'react-router-dom';
import { usePageContext } from 'vike-react/usePageContext';
import { useData } from 'vike-react/useData';
import { PublicRoutes } from '@/routes/publicRoutes';
import { AuthProvider } from '@/context/AuthContext';
import { SiteClosedPage } from '@/components/ui/SiteClosedPage';
import type { Data } from './+data';

const makeClient = (data: Data) => {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60_000,
        retry: false,
        refetchOnWindowFocus: false,
      },
    },
  });
  for (const seed of data?.seeds ?? []) {
    client.setQueryData(seed.key as any, seed.value);
  }
  return client;
};

export default function Page() {
  const data = useData<Data>();
  const pageContext = usePageContext();
  const [client] = useState(() => makeClient(data));
  const isServer = typeof window === 'undefined';

  if (data?.siteStatus?.shutdown) {
    return <SiteClosedPage status={data.siteStatus} />;
  }

  return (
    <QueryClientProvider client={client}>
      <AuthProvider deferred>
        {isServer ? (
          <StaticRouter location={pageContext.urlPathname}>
            <PublicRoutes elearnHost={Boolean(data?.elearnHost)} />
          </StaticRouter>
        ) : (
          <BrowserRouter>
            <PublicRoutes elearnHost={Boolean(data?.elearnHost)} />
          </BrowserRouter>
        )}
      </AuthProvider>
    </QueryClientProvider>
  );
}
