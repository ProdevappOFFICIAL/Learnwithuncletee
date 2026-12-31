import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ROUTES } from '@/routes/paths';
import { useAuth } from '@/context/AuthContext';
import { siteInfo } from '@/data/content';
import { siteLogoSrc } from '@/lib/branding';
import { ACCENT_HEX, SIDEBAR_BG } from '@/lib/pageAccess';
import { DashboardShellSkeleton } from '@/components/ui/Skeletons';
import { PROTECTED_ROBOTS, resolveProtectedPageMeta, withSiteName } from '@/routes/pageMeta';
import { WorkspaceSwitcher } from '@/components/dashboard/WorkspaceSwitcher';
import {
  ELEARN_NAV,
  filterElearnNav,
  firstAllowedElearnPath,
  type ElearnNavItem,
} from '@/data/elearnNav';
import { useElearnStaff } from '@/elearning/auth/ElearnAuthContext';

const findPermissionForPath = (items: ElearnNavItem[], pathname: string): string | null => {
  let best: { length: number; permission: string | null } | null = null;
  for (const item of items) {
    if (item.children) {
      const nested = findPermissionForPath(item.children, pathname);
      if (nested) return nested;
      continue;
    }
    if (!item.to) continue;
    const active =
      pathname === item.to ||
      (item.to !== ROUTES.elearnConsole && pathname.startsWith(`${item.to}/`));
    if (active && (!best || item.to.length > best.length)) {
      best = { length: item.to.length, permission: item.permission ?? null };
    }
  }
  return best?.permission ?? null;
};

const findActiveLabel = (items: ElearnNavItem[], pathname: string): string | null => {
  const matches: Array<{ length: number; label: string }> = [];
  const walk = (list: ElearnNavItem[]) => {
    for (const item of list) {
      if (item.children) walk(item.children);
      if (item.to) {
        const active =
          pathname === item.to ||
          (item.to !== ROUTES.elearnConsole && pathname.startsWith(`${item.to}/`));
        if (active) matches.push({ length: item.to.length, label: item.label });
      }
    }
  };
  walk(items);
  matches.sort((a, b) => b.length - a.length);
  return matches[0]?.label ?? null;
};

const filterByQuery = (items: ElearnNavItem[], q: string): ElearnNavItem[] => {
  if (!q) return items;
  const lower = q.toLowerCase();
  return items.flatMap((item) => {
    if (item.children) {
      const kids = filterByQuery(item.children, q);
      return kids.length ? [{ ...item, children: kids }] : [];
    }
    return item.label.toLowerCase().includes(lower) ? [item] : [];
  });
};

const containsActive = (item: ElearnNavItem, pathname: string): boolean =>
  Boolean(
    item.to &&
      (pathname === item.to ||
        (item.to !== ROUTES.elearnConsole && pathname.startsWith(`${item.to}/`))),
  ) || Boolean(item.children?.some((child) => containsActive(child, pathname)));

// Same flat sidebar row styling as the school admin DashboardLayout.
const rowBase =
  'lwu-nav-row group relative flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40';
const rowIdle = 'text-white/60 hover:bg-white/[0.07] hover:text-white';
const rowActive = 'bg-white/[0.12] text-white';
const rowContains = 'text-white hover:bg-white/[0.07]';

export const ElearnConsoleLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user: schoolUser } = useAuth();
  const { status, user, error, can, retry, signOutStaff } = useElearnStaff();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');

  const visibleNav = useMemo(() => filterElearnNav(ELEARN_NAV, can), [can]);
  const activeLabel = findActiveLabel(visibleNav, location.pathname) ?? 'Overview';
  const searching = Boolean(query.trim());
  const shownNav = searching ? filterByQuery(visibleNav, query.trim()) : visibleNav;

  // Auto-expand groups that contain the active route.
  useEffect(() => {
    setOpen(false);
    const next: Record<string, boolean> = {};
    for (const item of visibleNav) {
      if (item.children?.some((child) => containsActive(child, location.pathname))) {
        next[item.label] = true;
      }
    }
    if (Object.keys(next).length) setExpanded((prev) => ({ ...prev, ...next }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Protected document metadata (same pattern as the school dashboard).
  useEffect(() => {
    const meta = resolveProtectedPageMeta(location.pathname);
    document.title = withSiteName(meta?.title ?? activeLabel);
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.append(robots);
    }
    robots.content = PROTECTED_ROBOTS;
    document.querySelectorAll('link[rel="canonical"]').forEach((el) => el.remove());
  }, [activeLabel, location.pathname]);

  // While resolving / auto-linking the staff session show the same neutral
  // dashboard skeleton as the school portal (no "opening" message).
  if (status === 'loading' || status === 'linking') {
    return (
      <div className="min-h-screen bg-cream" aria-label="Loading portal">
        <DashboardShellSkeleton />
      </div>
    );
  }

  if (status === 'anonymous') {
    return <Navigate to={ROUTES.elearnStaffLogin} replace state={{ from: location.pathname }} />;
  }

  if (status === 'error') {
    const schoolAdmin = schoolUser?.role === 'ADMIN';
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream px-5">
        <section className="w-full max-w-md border border-line bg-white p-6 sm:p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded bg-amber-50 text-amber-700">
            <ShieldAlert size={20} aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-xl font-extrabold text-ink">
            Could not load this section
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {error ??
              'Your school admin account could not be linked. This can happen if the same email belongs to a non-admin account.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                retry().catch(() => {});
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded bg-brand-500 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
            >
              <RefreshCw size={14} aria-hidden="true" /> Try again
            </button>
            <Link
              to={ROUTES.elearnStaffLogin}
              className="inline-flex min-h-10 items-center rounded border border-line bg-white px-4 py-2 text-sm font-bold text-ink hover:border-brand-500 hover:text-brand-700"
            >
              Staff sign in
            </Link>
            {schoolAdmin && (
              <Link
                to={ROUTES.adminDashboard}
                className="inline-flex min-h-10 items-center rounded border border-line bg-white px-4 py-2 text-sm font-bold text-muted hover:text-ink"
              >
                School dashboard
              </Link>
            )}
          </div>
        </section>
      </main>
    );
  }

  // Authenticated STAFF (ADMIN or MEMBER)
  const showSchool = schoolUser?.role === 'ADMIN' || Boolean(user?.linkedFromSchool);
  const atRoot = location.pathname === ROUTES.elearnConsole;
  if (atRoot && !can('dashboard.view')) {
    const first = firstAllowedElearnPath(ELEARN_NAV, can);
    if (first) return <Navigate to={first} replace />;
  }

  const requiredPermission = findPermissionForPath(ELEARN_NAV, location.pathname);
  const allowed = !requiredPermission || can(requiredPermission);
  const initials = (user?.name ?? 'E').slice(0, 2).toUpperCase();

  const renderItems = (items: ElearnNavItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      if (item.children?.length) {
        const key = item.label;
        const isOpen = searching || (expanded[key] ?? containsActive(item, location.pathname));
        return (
          <div key={key}>
            <button
              type="button"
              onClick={() => setExpanded((prev) => ({ ...prev, [key]: !isOpen }))}
              aria-expanded={isOpen}
              className={`${rowBase} justify-between text-left ${
                containsActive(item, location.pathname) ? rowContains : rowIdle
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              <ChevronRight
                size={16}
                aria-hidden="true"
                className={`shrink-0 text-white/50 transition-transform duration-150 ${isOpen ? 'rotate-90' : ''}`}
              />
            </button>
            {isOpen && (
              <div className="ml-[21px] mt-0.5 space-y-0.5 border-l border-white/10 pl-2">
                {renderItems(item.children)}
              </div>
            )}
          </div>
        );
      }
      if (!item.to) return null;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === ROUTES.elearnConsole}
          onClick={() => setOpen(false)}
          className={({ isActive }) => `${rowBase} justify-between ${isActive ? rowActive : rowIdle}`}
        >
          <span className="flex min-w-0 items-center gap-3">
            <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{item.label}</span>
          </span>
        </NavLink>
      );
    });

  const sidebar = (
    <div
      className="lwu-sidebar flex h-full flex-col text-white"
      data-density="comfortable"
      data-rounded="true"
      style={{ backgroundColor: SIDEBAR_BG.default }}
    >
      <Link to={ROUTES.home} className="flex items-center gap-3 px-5 pb-3 pt-5">
        <img
          src={siteLogoSrc()}
          alt=""
          className="h-8 w-8 shrink-0 rounded-full border border-white/20 object-cover"
        />
        <span className="font-display text-sm font-extrabold leading-tight">{siteInfo.name}</span>
      </Link>

      <div className="px-3 pb-3">
        <WorkspaceSwitcher current="elearn" showSchool={showSchool} />
      </div>

      <div className="px-3 pb-3">
        <label className="lwu-nav-search flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-white/60 transition-colors focus-within:border-white/30">
          <Search size={17} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setQuery('');
                event.currentTarget.blur();
              }
            }}
            placeholder="Find"
            aria-label="Find in navigation"
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/50"
          />
          {searching && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      <nav className="scroll-slim flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Admin navigation">
        {visibleNav.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-white/50">
            No sections have been assigned to your account yet.
          </p>
        ) : shownNav.length ? (
          renderItems(shownNav)
        ) : (
          <p className="px-3 py-6 text-center text-sm text-white/50">No matches for “{query.trim()}”</p>
        )}
      </nav>

      <div className="space-y-0.5 border-t border-white/10 p-3">
        <div className="flex w-full items-center gap-3 rounded-md p-2">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime-accent text-sm font-extrabold text-brand-900">
              {initials}
            </span>
          )}
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold">{user?.name}</span>
            <span className="block truncate text-xs text-white/50">{user?.email}</span>
          </span>
        </div>
        <Link to="/elearning" className={`${rowBase} ${rowIdle}`}>
          <ExternalLink size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          <span className="truncate">Public Elearning</span>
        </Link>
        <Link to={ROUTES.home} className={`${rowBase} ${rowIdle}`}>
          <LayoutDashboard size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          <span className="truncate">Back to website</span>
        </Link>
        <button
          type="button"
          onClick={async () => {
            await signOutStaff();
            navigate(ROUTES.elearnStaffLogin, { replace: true });
          }}
          className={`${rowBase} ${rowIdle}`}
        >
          <LogOut size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          <span className="truncate">Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="lwu-portal-shell flex h-screen overflow-hidden bg-cream font-sans text-ink"
      style={{ '--lwu-accent': ACCENT_HEX.lime } as React.CSSProperties}
    >
      <aside className="relative hidden h-full w-72 shrink-0 lg:block">{sidebar}</aside>

      {open && (
        <div
          className="fixed inset-0 z-[60] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-brand-900/60"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">{sidebar}</aside>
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

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="z-40 shrink-0 border-b border-line bg-white/95 backdrop-blur">
          <div className="flex min-h-[68px] items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50 lg:hidden"
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="hidden text-[11px] font-bold uppercase tracking-[.18em] text-brand-700 sm:block">
                Admin Portal
              </p>
              <h1 className="truncate font-display text-lg font-extrabold leading-tight sm:text-xl">
                {activeLabel}
              </h1>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {showSchool && (
                <Link
                  to={ROUTES.adminDashboard}
                  className="hidden min-h-10 items-center rounded border border-line bg-white px-3 py-2 text-sm font-bold text-brand-800 hover:bg-brand-50 sm:inline-flex"
                >
                  School admin
                </Link>
              )}
              <span className="hidden items-center gap-2 rounded bg-brand-900 py-1.5 pl-1.5 pr-3 text-white sm:flex">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lime-accent text-[11px] font-extrabold text-brand-900">
                    {initials}
                  </span>
                )}
                <span className="text-xs font-bold">{user?.name}</span>
              </span>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-12 pt-4 sm:px-6 sm:py-8">
          <div className="mx-auto w-full">
            {allowed ? (
              <Outlet />
            ) : (
              <section className="mx-auto max-w-md border border-line bg-white p-6 text-center sm:p-8">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded bg-amber-50 text-amber-700">
                  <ShieldAlert size={20} aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-lg font-extrabold text-ink">
                  This section is not assigned to you
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  An administrator controls which sections each member can open. Ask them to grant
                  access if you need this page.
                </p>
                <Link
                  to={ROUTES.elearnConsole}
                  className="mt-4 inline-flex min-h-10 items-center rounded bg-brand-500 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
                >
                  Go to dashboard
                </Link>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
