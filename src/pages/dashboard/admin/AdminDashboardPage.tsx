import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, LayoutDashboard } from 'lucide-react';
import { ROUTES } from '@/routes/paths';
import { apiGet } from '@/lib/api';
import { LIST_GC } from '@/lib/pagedQuery';
import { BannerCard, Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, PageHeader, StatTile } from '@/components/dashboard/DashboardUI';
import { AdminDetailedDashboard } from './AdminDetailedDashboard';

interface AdminOverview {
  stats: Array<{ id: string; label: string; value: string; hint?: string }>;
  latestNotices: Array<{ id: string; title: string; category: string }>;
}

type DashboardView = 'simple' | 'detailed';

const VIEW_STORAGE_KEY = 'lwu_admin_dashboard_view';

const readInitialView = (queryView: string | null): DashboardView => {
  if (queryView === 'detailed' || queryView === 'simple') return queryView;
  try {
    const stored = localStorage.getItem(VIEW_STORAGE_KEY);
    if (stored === 'detailed' || stored === 'simple') return stored;
  } catch {
    /* ignore */
  }
  return 'simple';
};

export const AdminDashboardPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState<DashboardView>(() => readInitialView(searchParams.get('view')));

  const changeView = (next: DashboardView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'detailed') nextParams.set('view', 'detailed');
    else nextParams.delete('view');
    setSearchParams(nextParams, { replace: true });
  };

  // School snapshot: fresh for 2 minutes, kept 30 — navigating away and back
  // never refetches within the window.
  const overview = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiGet<AdminOverview>('/dashboard/admin'),
    staleTime: 2 * 60 * 1000,
    gcTime: LIST_GC,
    enabled: view === 'simple',
  });
  const data = overview.data?.data;

  const viewToggle = (
    <div
      role="group"
      aria-label="Dashboard view"
      className="inline-flex rounded-lg border border-line bg-white p-1 shadow-sm"
    >
      <button
        type="button"
        onClick={() => changeView('simple')}
        aria-pressed={view === 'simple'}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-bold transition ${
          view === 'simple' ? 'bg-brand-900 text-white' : 'text-muted hover:text-ink'
        }`}
      >
        <LayoutDashboard size={14} aria-hidden="true" /> Simple
      </button>
      <button
        type="button"
        onClick={() => changeView('detailed')}
        aria-pressed={view === 'detailed'}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-bold transition ${
          view === 'detailed' ? 'bg-brand-900 text-white' : 'text-muted hover:text-ink'
        }`}
      >
        <BarChart3 size={14} aria-hidden="true" /> Detailed
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title={view === 'detailed' ? 'Full school analytics 📊' : 'School at a glance 🏫'}
        text={
          view === 'detailed'
            ? 'Every sidebar area, performance across subjects, fees, enquiries and settings — all in one detailed view.'
            : 'Admissions, fees, staffing and academics — everything that needs your attention today.'
        }
        actions={
          <>
            {viewToggle}
            <Link to={ROUTES.adminAdmissions} className="hidden min-h-11 items-center rounded bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 xl:inline-flex">
              Review admissions
            </Link>
            <Link to={ROUTES.adminNews} className="inline-flex min-h-11 items-center rounded bg-brand-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
              Post announcement
            </Link>
          </>
        }
      />

      {view === 'detailed' ? (
        <AdminDetailedDashboard />
      ) : overview.isPending ? (
        <LoadingSkeleton rows={6} />
      ) : overview.isError || !data ? (
        <ErrorState message="Could not load overview" onRetry={() => overview.refetch()} />
      ) : (
        <>
          <BannerCard
            eyebrow="2026/27 session"
            title="One view of the whole school."
            text="Live enrolment, collections and grading queue below — all pulled from the database."
            image="/students_playing_games.jfif"
            action={
              <Link to={ROUTES.adminExams} className="inline-flex min-h-11 items-center rounded bg-lime-accent px-5 py-2.5 text-sm font-bold text-brand-900">View Exam & Test</Link>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.stats.map((s) => <StatTile key={s.id} label={s.label} value={s.value} hint={s.hint} />)}
          </div>

          <Card>
            <CardHead title="Latest announcements" sub="School-wide feed" link={{ to: ROUTES.adminNews, label: 'Manage news' }} />
            {data.latestNotices.length === 0 ? (
              <div className="px-5 py-5"><EmptyState message="No announcements yet." /></div>
            ) : (
              <ul className="divide-y divide-line">
                {data.latestNotices.map((n) => (
                  <li key={n.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <p className="text-sm font-bold">{n.title}</p>
                    <span className="text-xs text-muted">{n.category}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
};
