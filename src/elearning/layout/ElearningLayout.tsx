import { useEffect, useState } from 'react';
import { useLocation, Outlet } from 'react-router-dom';
import {
  ElearnLink as Link,
  useElearnNavigate as useNavigate,
  useIsElearnHost,
} from '@/elearning/host';
import { schoolSiteHref } from '@/elearning/hostUtils';
import {
  Bot,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogIn,
  Menu,
  MessageSquare,
  Newspaper,
  PlayCircle,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { useElearnLearner } from '../auth/ElearnAuthContext';
import { ElearnBrand } from '../components/ElearnBrand';
import { siteInfo } from '@/data/content';

const NAV_ITEMS = [
  { to: '/elearning', label: 'Home', icon: Home, end: true },
  { to: '/elearning/study', label: 'Study', icon: BookOpen },
  { to: '/elearning/videos', label: 'Videos', icon: PlayCircle },
  { to: '/elearning/practice', label: 'Practice', icon: GraduationCap },
  { to: '/elearning/past-questions', label: 'Past Questions', icon: ClipboardList },
  { to: '/elearning/questions', label: 'Ask & Answer', icon: MessageSquare },
  { to: '/elearning/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/elearning/news', label: 'News', icon: Newspaper },
  { to: '/elearning/me', label: 'My Learning', icon: LayoutDashboard },
  { to: '/elearning/ai', label: 'AI Study Buddy', icon: Bot },
];

const COLLAPSE_KEY = 'lwu_elearning_sidebar_collapsed_v1';

/**
 * Public Elearning shell: collapsible left sidebar (icon rail when collapsed),
 * top search bar, auth actions and landing-page brand styling.
 */
export const ElearningLayout = () => {
  const { user } = useElearnLearner();
  const navigate = useNavigate();
  const location = useLocation();
  const isElearnHost = useIsElearnHost();
  const schoolHref = schoolSiteHref('/', isElearnHost);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const avatar = user?.avatarUrl ?? null;

  // Restore the collapsed preference after mount (keeps SSR markup stable).
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (!q) {
      navigate('/elearning/search');
      return;
    }
    setMenuOpen(false);
    navigate(`/elearning/search?q=${encodeURIComponent(q)}`);
  };

  const isActive = (to: string, end?: boolean) =>
    end
      ? location.pathname === to
      : location.pathname === to || location.pathname.startsWith(`${to}/`);

  const renderSidebar = (isCollapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col border-r border-line bg-white">
      <div
        className={`flex items-center border-b border-line ${
          isCollapsed ? 'justify-center px-2 py-4' : 'justify-between gap-2 px-4 py-4'
        }`}
      >
        <ElearnBrand showName={!isCollapsed} size="md" />
        {!isCollapsed && !isMobile && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
        )}
        {isMobile && (
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
          >
            <X size={17} aria-hidden="true" />
          </button>
        )}
      </div>

      {isCollapsed && !isMobile && (
        <div className="px-2 pt-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="flex h-9 w-full items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <nav
        className="scroll-slim flex-1 space-y-1 overflow-y-auto px-2 py-3"
        aria-label="Elearning navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to, item.end);
          return (
            <Link
              key={item.to}
              to={item.to}
              title={isCollapsed ? item.label : undefined}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-10 items-center rounded text-sm font-semibold transition ${
                isCollapsed ? 'justify-center px-0' : 'gap-3 px-3'
              } ${active ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-cream hover:text-brand-800'}`}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-2">
        <a
          href={schoolHref}
          title={isCollapsed ? 'Back to school website' : undefined}
          className={`flex min-h-10 items-center rounded text-xs font-bold text-muted transition hover:bg-cream hover:text-brand-800 ${
            isCollapsed ? 'justify-center px-0' : 'gap-2 px-3'
          }`}
        >
          <ChevronLeft size={16} aria-hidden="true" className="shrink-0" />
          {!isCollapsed && <span className="truncate">Back to school website</span>}
        </a>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-cream text-ink">
      {/* Desktop sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[60] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Elearning menu"
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-brand-900/60"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl">
            {renderSidebar(false, true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
          <div className="flex min-h-[64px] items-center gap-2 px-4 sm:min-h-[68px] sm:gap-3 sm:px-6">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50 sm:h-10 sm:w-10 lg:hidden"
            >
              <Menu size={18} aria-hidden="true" />
            </button>

            <div className="hidden min-w-0 sm:block lg:hidden">
              <ElearnBrand size="sm" />
            </div>

            <form onSubmit={submitSearch} role="search" className="hidden min-w-0 flex-1 justify-center px-4 md:flex">
              <label className="relative block w-full max-w-xl">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search lessons, videos, past questions…"
                  aria-label="Search Elearning"
                  className="min-h-11 w-full rounded-full border border-line bg-cream pl-10 pr-4 text-sm text-ink outline-none transition focus:border-brand-500 focus:bg-white"
                />
              </label>
            </form>

            <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Link
                to="/elearning/search"
                aria-label="Search Elearning"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-brand-800 hover:border-brand-500 sm:h-10 sm:w-10 md:hidden"
              >
                <Search size={17} aria-hidden="true" />
              </Link>

              {user ? (
                <Link
                  to="/elearning/me"
                  className="flex min-h-10 items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2 hover:border-brand-400 sm:pr-3"
                >
                  {avatar ? (
                    <img src={avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-900 text-[10px] font-extrabold text-lime-accent">
                      {user.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate text-xs font-bold text-ink sm:block">
                    {user.name.split(' ')[0]}
                  </span>
                </Link>
              ) : (
                <>
                  <Link
                    to="/elearning/login"
                    aria-label="Log In"
                    className="inline-flex h-9 w-9 items-center justify-center rounded border border-line bg-white text-sm font-bold text-brand-800 transition hover:border-brand-500 sm:h-10 sm:w-auto sm:gap-1.5 sm:px-3 md:px-4"
                  >
                    <LogIn size={15} aria-hidden="true" />
                    <span className="hidden sm:inline">Log In</span>
                  </Link>
                  <Link
                    to="/elearning/register"
                    className="inline-flex h-9 items-center rounded bg-brand-900 px-2.5 text-xs font-bold text-white transition hover:bg-brand-700 sm:h-10 sm:px-4 sm:text-sm"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-line bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
            <ElearnBrand size="sm" />
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-muted">
              <a href={schoolHref} className="hover:text-brand-700">School website</a>
              <Link to="/elearning/study" className="hover:text-brand-700">Study</Link>
              <Link to="/elearning/practice" className="hover:text-brand-700">Practice</Link>
              <Link to="/elearning/questions" className="hover:text-brand-700">Ask &amp; Answer</Link>
            </div>
            <p className="w-full text-[11px] text-muted sm:w-auto">
              © {new Date().getFullYear()} {siteInfo.name}. Study notes, video lessons and CBT practice.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};
