import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, Clock, KeyRound, LockKeyhole, Palette, ShieldCheck, Users } from 'lucide-react';
import { Card, CardHead, EmptyState, ErrorState, LoadingSkeleton, Pill, StatTile } from '@/components/dashboard/DashboardUI';
import { apiGet } from '@/lib/api';
import { ROUTES } from '@/routes/paths';
import type { SiteStatus } from '@/lib/siteStatus';

interface OwnerOverview {
  totals: { total: number; active: number; suspended: number; activeSessions: number };
  roles: Array<{ role: string; total: number; active: number; suspended: number }>;
  siteStatus: SiteStatus;
  recentAudit: Array<{ id: string; action: string; description: string; createdAt: string; userId?: string | null }>;
}

const roleTone: Record<string, 'amber' | 'emerald' | 'sky' | 'violet' | 'ink' | 'rose'> = {
  OWNER: 'violet',
  ADMIN: 'emerald',
  TEACHER: 'sky',
  MEMBER: 'amber',
  STUDENT: 'ink',
  PARENT: 'rose',
};

const QUICK_LINKS = [
  { to: ROUTES.ownerAccess, label: 'Access Matrix', text: 'Show or hide every admin, student and teacher page per role or user.', icon: ShieldCheck },
  { to: ROUTES.ownerLayoutStudio, label: 'Layout Studio', text: 'Reorder, rename, hide and theme sidebars for any role or person.', icon: Palette },
  { to: ROUTES.ownerLocks, label: 'Locks & Gates', text: 'Require an extra sign-in password or lock individual pages.', icon: LockKeyhole },
  { to: ROUTES.ownerNotifications, label: 'Notifications', text: 'Push targeted notices to the dashboard notification drawer.', icon: Bell },
  { to: ROUTES.ownerAccounts, label: 'Accounts', text: 'Disable accounts, force sign-out and manage access.', icon: Users },
  { to: ROUTES.ownerSecurity, label: 'Owner Security', text: 'Change the owner password and review protections.', icon: KeyRound },
];

export const OwnerOverviewPage = () => {
  const overview = useQuery({
    queryKey: ['owner-overview'],
    queryFn: async () => (await apiGet<OwnerOverview>('/owner/overview')).data,
    refetchInterval: 30_000,
    retry: false,
  });

  if (overview.isPending) return <LoadingSkeleton rows={5} />;
  if (overview.isError) return <ErrorState message="Could not load owner overview" onRetry={() => overview.refetch()} />;
  const data = overview.data;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">God Mode</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold">School command center</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Live account, access and website overview. Everything here is owner-only and audit-logged.
          </p>
        </div>
        <Pill tone={data.siteStatus.shutdown ? 'rose' : 'emerald'}>
          {data.siteStatus.shutdown ? `SHUT DOWN · ${data.siteStatus.preset}` : 'WEBSITE ONLINE'}
        </Pill>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Total accounts" value={data.totals.total.toLocaleString()} hint="All roles" />
        <StatTile label="Active accounts" value={data.totals.active.toLocaleString()} hint="Can sign in" />
        <StatTile label="Suspended" value={data.totals.suspended.toLocaleString()} hint="Blocked accounts" />
        <StatTile label="Active sessions" value={data.totals.activeSessions.toLocaleString()} hint="Signed-in devices" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <Card>
          <CardHead title="Users by role" sub="Active and suspended accounts in this workspace." />
          <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.roles.map((row) => (
              <div key={row.role} className="rounded border border-line bg-cream px-3 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold">{row.role}</span>
                  <Pill tone={roleTone[row.role] ?? 'ink'}>{row.total}</Pill>
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  {row.active} active · {row.suspended} suspended
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead
            title="Recent owner activity"
            sub="Latest audit events across the school."
            link={{ to: ROUTES.ownerAudit, label: 'View audit trail' }}
          />
          {data.recentAudit.length === 0 ? (
            <div className="p-5">
              <EmptyState message="No audit activity yet." />
            </div>
          ) : (
            <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
              {data.recentAudit.map((item) => (
                <li key={item.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase text-brand-700">{item.action}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                      <Clock size={10} aria-hidden="true" /> {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink">{item.description}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <CardHead title="Owner tools" sub="Jump straight into the console sections." />
        <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group rounded-lg border border-line bg-white p-4 transition hover:border-brand-400 hover:bg-brand-50/40"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-900 text-lime-accent">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-extrabold text-ink group-hover:text-brand-700">{item.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{item.text}</p>
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
