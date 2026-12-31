import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  CircleHelp,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogIn,
  Menu,
  PlayCircle,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { useElearnLearner } from '../auth/ElearnAuthContext';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { ROUTES } from '@/routes/paths';
import { siteLogoSrc } from '@/lib/branding';

const NAV_ITEMS = [
  { to: '/elearning', label: 'Home', end: true, icon: Home },
  { to: '/elearning/study', label: 'Study', icon: BookOpen },
  { to: '/elearning/videos', label: 'Videos', icon: PlayCircle },
  { to: '/elearning/practice', label: 'Practice', icon: GraduationCap },
  { to: '/elearning/past-questions', label: 'Past Questions', icon: LayoutDashboard },
  { to: '/elearning/questions', label: 'Ask & Answer', icon: CircleHelp },
  { to: '/elearning/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/elearning/news', label: 'News', icon: BookOpen },
];

const MOBILE_TABS = [
  { to: '/elearning', label: 'Home', end: true, icon: Home },
  { to: '/elearning/study', label: 'Study', icon: BookOpen },
  { to: '/elearning/practice', label: 'Practice', icon: GraduationCap },
  { to: '/elearning/questions', label: 'Q&A', icon: CircleHelp },
  { to: '/elearning/me', label: 'Me', icon: LayoutDashboard },
];

export const ElearningLayout = ({
  title = 'Elearning',
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: React.ReactNode;
}) => {
  const { user } = useElearnLearner();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const avatar = user?.avatarUrl ?? null;

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    setMenuOpen(false);
    navigate(`/elearning/search?q=${encodeURIComponent(q)}`);
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3 py-1.5 text-xs font-bold transition ${
      isActive ? 'bg-emerald-50 text-emerald-800' : 'text-muted hover:bg-cream hover:text-ink'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf8] text-ink">
      <PageMetadata
        title={title === 'Elearning' ? 'Elearning | Learnwithuncletee' : `${title} | Learnwithuncletee Elearning`}
        description={
          description ??
          'Learnwithuncletee Elearning — study notes, video lessons, CBT practice, past questions, Q&A and AI study help for JSS and SSS students.'
        }
      />

      <header className="sticky top-0 z-50 border-b border-emerald-950/10 bg-white/95 backdrop-blur">
        <div className="border-b border-emerald-950/5 bg-emerald-950 text-emerald-50">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-[10px] font-semibold tracking-wide sm:px-6">
            <span className="inline-flex items-center gap-1.5">
              <span className="flex h-4 w-4 items-center justify-center rounded bg-lime-300 text-[8px] font-black text-emerald-950">
                L
              </span>
              Learnwithuncletee Elearning
            </span>
            <Link to={ROUTES.home} className="text-emerald-100/80 hover:text-white">
              ← Back to school website
            </Link>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
          <Link to="/elearning" className="flex shrink-0 items-center gap-2" aria-label="Elearning home">
            <img
              src={siteLogoSrc()}
              alt=""
              className="h-9 w-9 rounded-full border border-emerald-100 object-cover"
            />
            <span className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-ink">Learnwithuncletee</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-[0.14em] text-emerald-800">
                Elearning
              </span>
            </span>
          </Link>

          <nav className="ml-2 hidden flex-1 items-center gap-0.5 lg:flex" aria-label="Elearning">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <form onSubmit={submitSearch} className="ml-auto hidden min-w-0 md:block" role="search">
            <label className="relative block">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search lessons, past questions…"
                aria-label="Search Elearning"
                className="min-h-9 w-44 rounded-full border border-line bg-[#f7faf8] pl-8 pr-3 text-xs outline-none transition focus:border-emerald-500 lg:w-56"
              />
            </label>
          </form>

          <div className="ml-auto flex items-center gap-1.5 md:ml-0">
            <Link
              to="/elearning/ai"
              title="AI Study Buddy"
              aria-label="AI Study Buddy"
              className={`hidden h-9 w-9 items-center justify-center rounded-full border text-emerald-800 sm:flex ${
                location.pathname.startsWith('/elearning/ai')
                  ? 'border-emerald-500 bg-emerald-50'
                  : 'border-line bg-white hover:border-emerald-400'
              }`}
            >
              <Bot size={16} aria-hidden="true" />
            </Link>
            <Link
              to="/elearning/search"
              aria-label="Search Elearning"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-emerald-800 md:hidden"
            >
              <Search size={16} aria-hidden="true" />
            </Link>
            {user ? (
              <Link
                to="/elearning/me"
                className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2.5 hover:border-emerald-400"
              >
                {avatar ? (
                  <img src={avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-900 text-[10px] font-extrabold text-lime-300">
                    {user.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[90px] truncate text-[11px] font-extrabold text-ink sm:block">
                  {user.name.split(' ')[0]}
                </span>
              </Link>
            ) : (
              <Link
                to="/elearning/login"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-900 px-3 text-[11px] font-extrabold text-white hover:bg-emerald-700"
              >
                <LogIn size={13} aria-hidden="true" /> <span className="hidden sm:inline">Sign in</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label={menuOpen ? 'Close Elearning menu' : 'Open Elearning menu'}
              aria-expanded={menuOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-emerald-900 lg:hidden"
            >
              {menuOpen ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-line bg-white px-4 pb-4 pt-2 lg:hidden">
            <form onSubmit={submitSearch} className="mb-2 md:hidden" role="search">
              <label className="relative block">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search lessons, past questions…"
                  aria-label="Search Elearning"
                  className="min-h-10 w-full rounded-full border border-line bg-[#f7faf8] pl-8 pr-3 text-sm outline-none focus:border-emerald-500"
                />
              </label>
            </form>
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold ${
                        isActive ? 'bg-emerald-50 text-emerald-800' : 'text-ink hover:bg-cream'
                      }`
                    }
                  >
                    <Icon size={16} aria-hidden="true" /> {item.label}
                  </NavLink>
                );
              })}
              <NavLink
                to="/elearning/me"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink hover:bg-cream"
              >
                <LayoutDashboard size={16} aria-hidden="true" /> My Learning
              </NavLink>
              <NavLink
                to="/elearning/ai"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink hover:bg-cream"
              >
                <Bot size={16} aria-hidden="true" /> AI Study Buddy
              </NavLink>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 pb-24 lg:pb-0">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</div>
      </main>

      <footer className="border-t border-emerald-950/10 bg-white pb-24 lg:pb-0">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <p className="flex items-center gap-2 text-sm font-extrabold text-ink">
              <img src={siteLogoSrc()} alt="" className="h-8 w-8 rounded-full border border-line object-cover" />
              Learnwithuncletee Elearning
            </p>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-muted">
              Study notes, video lessons, CBT practice, past questions and AI study help — built for
              Learnwithuncletee pupils and teachers.
            </p>
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800">Learn</p>
            <ul className="mt-2 space-y-1.5 text-xs font-semibold text-muted">
              <li><Link to="/elearning/study" className="hover:text-emerald-800">Study library</Link></li>
              <li><Link to="/elearning/videos" className="hover:text-emerald-800">Video lessons</Link></li>
              <li><Link to="/elearning/practice" className="hover:text-emerald-800">CBT practice</Link></li>
              <li><Link to="/elearning/past-questions" className="hover:text-emerald-800">Past questions</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800">Community</p>
            <ul className="mt-2 space-y-1.5 text-xs font-semibold text-muted">
              <li><Link to="/elearning/questions" className="hover:text-emerald-800">Ask & Answer</Link></li>
              <li><Link to="/elearning/leaderboard" className="hover:text-emerald-800">Leaderboard</Link></li>
              <li><Link to="/elearning/me" className="hover:text-emerald-800">My Learning</Link></li>
              <li><Link to={ROUTES.home} className="hover:text-emerald-800">School website</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line px-4 py-3 text-center text-[10px] text-muted sm:px-6">
          © {new Date().getFullYear()} Learnwithuncletee · Elearning (preview with sample content)
        </div>
      </footer>

      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-emerald-950/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Elearning quick navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.end
                ? location.pathname === tab.to
                : location.pathname === tab.to || location.pathname.startsWith(`${tab.to}/`);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[9px] font-extrabold ${
                  active ? 'text-emerald-800' : 'text-muted'
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
