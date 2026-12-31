import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ROUTES } from '@/routes/paths';
import { useAuth } from '@/context/AuthContext';
import { siteLogoSrc } from '@/lib/branding';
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
    const active = pathname === item.to || (item.to !== ROUTES.elearnConsole && pathname.startsWith(`${item.to}/`));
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
        const active = pathname === item.to || (item.to !== ROUTES.elearnConsole && pathname.startsWith(`${item.to}/`));
        if (active) matches.push({ length: item.to.length, label: item.label });
      }
    }
  };
  walk(items);
  matches.sort((a, b) => b.length - a.length);
  return matches[0]?.label ?? null;
};

const rowBase =
  'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition';

export const ElearnConsoleLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user: schoolUser } = useAuth();
  const { status, user, permissions, error, can, retry, signOutStaff } = useElearnStaff();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const visibleNav = useMemo(() => filterElearnNav(ELEARN_NAV, can), [can]);
  const activeLabel = findActiveLabel(visibleNav, location.pathname) ?? 'Elearn Console';

  // Auto-expand groups that contain the active route.
  useEffect(() => {
    setOpen(false);
    const next: Record<string, boolean> = {};
    for (const item of visibleNav) {
      if (item.children?.some((child) => child.to && location.pathname.startsWith(child.to))) {
        next[item.label] = true;
      }
    }
    if (Object.keys(next).length) setExpanded((prev) => ({ ...prev, ...next }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Protected document metadata for the Elearn console.
  useEffect(() => {
    document.title = `${activeLabel} — Elearn Console | Learnwithuncletee`;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.append(robots);
    }
    robots.content = 'noindex, nofollow';
    document.querySelectorAll('link[rel="canonical"]').forEach((el) => el.remove());
  }, [activeLabel, location.pathname]);

  if (status === 'loading' || status === 'linking') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf8] px-5">
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-line bg-white px-8 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-900 text-lime-300">
            <Loader2 size={22} className="animate-spin" aria-hidden="true" />
          </span>
          <p className="text-sm font-extrabold text-ink">
            {status === 'linking' ? 'Linking your school admin account…' : 'Opening Elearn console…'}
          </p>
          <p className="max-w-xs text-xs leading-relaxed text-muted">
            {status === 'linking'
              ? 'Your school admin login is being used to open a linked Elearn admin session.'
              : 'Checking your Elearn staff session.'}
          </p>
        </div>
      </main>
    );
  }

  if (status === 'anonymous') {
    return <Navigate to={ROUTES.elearnStaffLogin} replace state={{ from: location.pathname }} />;
  }

  if (status === 'error') {
    const schoolAdmin = schoolUser?.role === 'ADMIN';
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf8] px-5">
        <section className="w-full max-w-md rounded-3xl border border-line bg-white p-6 text-center sm:p-8">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <ShieldAlert size={22} aria-hidden="true" />
          </span>
          <h1 className="mt-3 font-display text-xl font-extrabold text-ink">
            Could not open the Elearn console
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {error ??
              'Your school admin account could not be linked to Elearn. This can happen if the same email belongs to a non-admin Elearn account.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                retry().catch(() => {});
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700"
            >
              <RefreshCw size={13} aria-hidden="true" /> Try again
            </button>
            <Link
              to={ROUTES.elearnStaffLogin}
              className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 text-xs font-extrabold text-emerald-800 hover:border-emerald-400"
            >
              Staff sign in
            </Link>
            {schoolAdmin && (
              <Link
                to={ROUTES.adminDashboard}
                className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 text-xs font-extrabold text-muted hover:text-ink"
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
  const roleLabel = user?.role === 'ADMIN' ? 'Administrator' : 'Member';

  const isActive = (to?: string) =>
    Boolean(to) &&
    (location.pathname === to ||
      (to !== ROUTES.elearnConsole && location.pathname.startsWith(`${to}/`)));

  const renderLeaf = (item: ElearnNavItem) => {
    if (!item.to) return null;
    const Icon = item.icon;
    const active = isActive(item.to);
    return (
      <Link
        key={item.to}
        to={item.to}
        aria-current={active ? 'page' : undefined}
        className={`${rowBase} ${
          active
            ? 'bg-lime-300 font-extrabold text-emerald-950 shadow-sm'
            : 'text-emerald-50/75 hover:bg-white/10 hover:text-white'
        }`}
      >
        <Icon size={16} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const renderNav = (items: ElearnNavItem[]) =>
    items.map((item) => {
      if (item.children?.length) {
        const isOpen = expanded[item.label] ?? false;
        const hasActiveChild = item.children.some((child) => isActive(child.to));
        const Icon = item.icon;
        return (
          <div key={item.label}>
            <button
              type="button"
              onClick={() => setExpanded((prev) => ({ ...prev, [item.label]: !isOpen }))}
              aria-expanded={isOpen}
              className={`${rowBase} ${
                hasActiveChild ? 'text-white' : 'text-emerald-50/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon size={16} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {isOpen && (
              <div className="ml-4 mt-0.5 space-y-0.5 border-l border-white/10 pl-2">
                {item.children.map(renderLeaf)}
              </div>
            )}
          </div>
        );
      }
      return <div key={item.to ?? item.label}>{renderLeaf(item)}</div>;
    });

  const sidebar = (
    <div className="flex h-full flex-col bg-emerald-950 text-white">
      <div className="flex items-center gap-2.5 px-5 pb-4 pt-5">
        <img
          src={siteLogoSrc()}
          alt=""
          className="h-9 w-9 shrink-0 rounded-full border border-white/20 object-cover"
        />
        <div className="min-w-0 leading-tight">
          <p className="truncate font-display text-sm font-extrabold">Learnwithuncletee</p>
          <span className="mt-0.5 inline-flex items-center rounded-full bg-lime-300/15 px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.16em] text-lime-300">
            Elearn Console
          </span>
        </div>
      </div>

      <div className="px-3 pb-3">
        <WorkspaceSwitcher current="elearn" showSchool={showSchool} />
      </div>

      <nav className="scroll-slim flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Elearn console navigation">
        {visibleNav.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-4 text-center text-xs leading-relaxed text-emerald-50/65">
            No sections have been assigned to your account yet. Ask an administrator to grant
            access.
          </p>
        ) : (
          renderNav(visibleNav)
        )}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.05] p-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime-300 text-xs font-extrabold text-emerald-950">
            {initials}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-xs font-extrabold text-white">{user?.name}</span>
            <span className="block truncate text-[10px] font-semibold text-emerald-50/55">
              {roleLabel}
              {user?.linkedFromSchool ? ' · linked to school admin' : ''}
              {user?.role === 'MEMBER' ? ` · ${permissions.length} access` : ''}
            </span>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/elearning"
            className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-bold text-emerald-50/70 transition hover:bg-white/10 hover:text-white"
          >
            <ExternalLink size={13} aria-hidden="true" /> Public site
          </Link>
          <Link
            to={ROUTES.home}
            className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-bold text-emerald-50/70 transition hover:bg-white/10 hover:text-white"
          >
            <LayoutDashboard size={13} aria-hidden="true" /> School site
          </Link>
        </div>
        <button
          type="button"
          onClick={async () => {
            await signOutStaff();
            navigate(ROUTES.elearnStaffLogin, { replace: true });
          }}
          className={`${rowBase} text-emerald-50/70 hover:bg-white/10 hover:text-white`}
        >
          <LogOut size={16} aria-hidden="true" /> Sign out of Elearn
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#f7faf8] text-ink">
      <aside className="hidden w-72 shrink-0 lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Elearn console menu">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-emerald-950/60"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[86vw]">{sidebar}</aside>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-emerald-950"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="z-40 flex min-h-[64px] shrink-0 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-emerald-900 hover:bg-emerald-50 lg:hidden"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="hidden text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-700 sm:block">
              Elearn Console · {roleLabel}
            </p>
            <h1 className="truncate font-display text-base font-extrabold leading-tight text-ink sm:text-lg">
              {activeLabel}
            </h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {showSchool && (
              <Link
                to={ROUTES.adminDashboard}
                className="hidden min-h-9 items-center rounded-full border border-line bg-white px-3 text-[11px] font-extrabold text-emerald-800 hover:border-emerald-400 sm:inline-flex"
              >
                School admin
              </Link>
            )}
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-900 text-[10px] font-extrabold text-lime-300">
              {initials}
            </span>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-12 pt-5 sm:px-6 sm:py-7">
          <div className="mx-auto w-full max-w-6xl">
            {allowed ? (
              <Outlet />
            ) : (
              <section className="mx-auto max-w-md rounded-3xl border border-line bg-white p-6 text-center sm:p-8">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <ShieldAlert size={22} aria-hidden="true" />
                </span>
                <h2 className="mt-3 font-display text-lg font-extrabold text-ink">
                  This section is not assigned to you
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  An Elearn administrator controls which sections each member can open. Ask them
                  to grant access if you need this page.
                </p>
                <Link
                  to={ROUTES.elearnConsole}
                  className="mt-4 inline-flex min-h-10 items-center rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  Go to my dashboard
                </Link>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
