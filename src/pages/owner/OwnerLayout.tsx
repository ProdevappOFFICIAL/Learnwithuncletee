import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { DashboardPageSkeleton as OwnerPageSkeleton } from '@/components/ui/Skeletons';
import {
  Bell,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Palette,
  Power,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { useAuth } from '@/context/AuthContext';
import { ROUTES } from '@/routes/paths';

export const OWNER_NAV = [
  { to: ROUTES.ownerDashboard, label: 'Overview', icon: LayoutDashboard, end: true },
  { to: ROUTES.ownerSiteControl, label: 'Site Control', icon: Power, end: false },
  { to: ROUTES.ownerAccounts, label: 'Accounts', icon: Users, end: false },
  { to: ROUTES.ownerAccess, label: 'Access Matrix', icon: ShieldCheck, end: false },
  { to: ROUTES.ownerLayoutStudio, label: 'Layout Studio', icon: Palette, end: false },
  { to: ROUTES.ownerLocks, label: 'Locks & Gates', icon: LockKeyhole, end: false },
  { to: ROUTES.ownerNotifications, label: 'Notifications', icon: Bell, end: false },
  { to: ROUTES.ownerSecurity, label: 'Security', icon: KeyRound, end: false },
  { to: ROUTES.ownerAudit, label: 'Audit Trail', icon: ScrollText, end: false },
] as const;

const OWNER_QUERY_KEYS = [
  'owner-overview',
  'owner-users',
  'owner-site-control',
  'owner-access',
  'owner-layouts',
  'owner-locks',
  'owner-notifications',
  'owner-audit',
  'owner-pages',
];

export const OwnerLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const refreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all(
        OWNER_QUERY_KEYS.map((key) =>
          qc.invalidateQueries({ queryKey: key.startsWith('owner-') ? [key] : [key] }),
        ),
      );
    } finally {
      setRefreshing(false);
    }
  };

  const doLogout = async () => {
    await logout();
    navigate(ROUTES.ownerLogin, { replace: true });
  };

  const active = OWNER_NAV.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  );

  const sidebar = () => (
    <div className="flex h-full flex-col bg-[#06170e] text-white">
      <div className="flex items-center gap-3 px-5 pb-4 pt-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime-accent text-brand-900">
          <ShieldCheck size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-lime-accent">Owner Console</p>
          <p className="truncate font-display text-base font-extrabold">God Mode</p>
        </div>
      </div>

      <nav className="scroll-slim flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Owner console navigation">
        {OWNER_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-white/[0.12] text-white' : 'text-white/60 hover:bg-white/[0.07] hover:text-white'
                }`
              }
            >
              <Icon size={17} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-3">
        <div className="flex items-center gap-2 rounded-md bg-white/[0.05] px-3 py-2.5">
          <UserCog size={16} aria-hidden="true" className="shrink-0 text-lime-accent" />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold">{user?.user_name ?? 'Owner'}</p>
            <p className="truncate text-[10px] text-white/45">{user?.user_email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void doLogout()}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-white/60 hover:bg-white/[0.07] hover:text-white"
        >
          <LogOut size={17} aria-hidden="true" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream text-ink">
      <PageMetadata
        title={active ? `${active.label} · Owner Console` : 'Owner Console'}
        description="Owner-only control of the Learnwithuncletee platform."
        robots="noindex, nofollow"
      />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{sidebar()}</aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Owner menu">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">{sidebar()}</aside>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded bg-white text-brand-900"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06170e] text-white lg:border-line lg:bg-white lg:text-ink">
          <div className="flex min-h-[64px] items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open owner navigation"
              className="flex h-10 w-10 items-center justify-center rounded border border-white/20 text-white lg:hidden"
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime-accent lg:text-brand-700">
                Owner Console
              </p>
              <h1 className="truncate font-display text-lg font-extrabold leading-tight">
                {active?.label ?? 'Overview'}
              </h1>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => void refreshAll()}
                aria-label="Refresh owner data"
                title="Refresh all data"
                className="flex h-10 w-10 items-center justify-center rounded border border-white/20 text-white hover:bg-white/10 lg:border-line lg:text-brand-800 lg:hover:bg-brand-50"
              >
                <RefreshCw size={16} aria-hidden="true" className={refreshing ? 'animate-spin' : ''} />
              </button>
              <Link
                to={ROUTES.ownerSiteControl}
                className="inline-flex min-h-10 items-center gap-2 rounded bg-lime-accent px-3 text-xs font-extrabold text-brand-900 hover:bg-white lg:bg-brand-900 lg:text-white lg:hover:bg-brand-700"
              >
                <Power size={14} aria-hidden="true" /> Kill switch
              </Link>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-7xl">
            <Suspense fallback={<OwnerPageSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};
