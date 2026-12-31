import {
  Atom,
  Award,
  BarChart3,
  Book,
  Bookmark,
  BookMarked,
  BookOpen,
  Bot,
  Brain,
  Calculator,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Code2,
  Compass,
  Crown,
  Dna,
  FileQuestion,
  FileText,
  FlaskConical,
  Flame,
  Globe2,
  GraduationCap,
  Landmark,
  Languages,
  Library,
  Lightbulb,
  ListChecks,
  Medal,
  MessageSquare,
  Microscope,
  Monitor,
  Music2,
  Newspaper,
  Palette,
  PenLine,
  PlayCircle,
  Rocket,
  Scale,
  ScrollText,
  Search,
  Sparkles,
  Sprout,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Video,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';

/** Icon key → Lucide icon. Keys are stored in the Elearn API (`icon` fields). */
export const ELEARN_ICONS: Record<string, LucideIcon> = {
  calculator: Calculator,
  'book-open': BookOpen,
  microscope: Microscope,
  atom: Atom,
  'flask-conical': FlaskConical,
  dna: Dna,
  'trending-up': TrendingUp,
  landmark: Landmark,
  'book-marked': BookMarked,
  monitor: Monitor,
  scale: Scale,
  sprout: Sprout,
  'graduation-cap': GraduationCap,
  book: Book,
  bookmark: Bookmark,
  video: Video,
  'play-circle': PlayCircle,
  newspaper: Newspaper,
  'calendar-days': CalendarDays,
  target: Target,
  'pen-line': PenLine,
  trophy: Trophy,
  flame: Flame,
  star: Star,
  crown: Crown,
  medal: Medal,
  rocket: Rocket,
  sparkles: Sparkles,
  lightbulb: Lightbulb,
  'message-square': MessageSquare,
  bot: Bot,
  brain: Brain,
  globe: Globe2,
  music: Music2,
  palette: Palette,
  languages: Languages,
  code: Code2,
  clock: Clock,
  award: Award,
  library: Library,
  'clipboard-list': ClipboardList,
  'file-question': FileQuestion,
  'file-text': FileText,
  'list-checks': ListChecks,
  'check-circle': CheckCircle2,
  'bar-chart': BarChart3,
  search: Search,
  compass: Compass,
  'wifi-off': WifiOff,
  'scroll-text': ScrollText,
  users: Users,
};

/** Options offered by the admin icon pickers. */
export const ELEARN_ICON_OPTIONS: Array<{ key: string; label: string }> = [
  { key: 'book-open', label: 'Open book' },
  { key: 'bookmark', label: 'Bookmark' },
  { key: 'calculator', label: 'Calculator' },
  { key: 'microscope', label: 'Microscope' },
  { key: 'atom', label: 'Atom' },
  { key: 'flask-conical', label: 'Flask' },
  { key: 'dna', label: 'DNA' },
  { key: 'trending-up', label: 'Trending chart' },
  { key: 'landmark', label: 'Landmark' },
  { key: 'book-marked', label: 'Bookmarked book' },
  { key: 'monitor', label: 'Computer monitor' },
  { key: 'scale', label: 'Scales' },
  { key: 'sprout', label: 'Sprout' },
  { key: 'graduation-cap', label: 'Graduation cap' },
  { key: 'video', label: 'Video' },
  { key: 'play-circle', label: 'Play' },
  { key: 'newspaper', label: 'Newspaper' },
  { key: 'calendar-days', label: 'Calendar' },
  { key: 'target', label: 'Target' },
  { key: 'pen-line', label: 'Pen' },
  { key: 'trophy', label: 'Trophy' },
  { key: 'flame', label: 'Flame' },
  { key: 'star', label: 'Star' },
  { key: 'crown', label: 'Crown' },
  { key: 'rocket', label: 'Rocket' },
  { key: 'sparkles', label: 'Sparkles' },
  { key: 'lightbulb', label: 'Lightbulb' },
  { key: 'message-square', label: 'Message' },
  { key: 'bot', label: 'Robot' },
  { key: 'brain', label: 'Brain' },
  { key: 'globe', label: 'Globe' },
  { key: 'languages', label: 'Languages' },
  { key: 'code', label: 'Code' },
  { key: 'award', label: 'Award' },
  { key: 'library', label: 'Library' },
];

const SUBJECT_SLUG_ICONS: Record<string, string> = {
  mathematics: 'calculator',
  'english-language': 'book-open',
  'basic-science': 'microscope',
  physics: 'atom',
  chemistry: 'flask-conical',
  biology: 'dna',
  economics: 'trending-up',
  government: 'landmark',
  literature: 'book-marked',
  'computer-studies': 'monitor',
  'civic-education': 'scale',
  'agricultural-science': 'sprout',
};

export const normaliseIconKey = (value?: string | null): string | null => {
  const key = String(value ?? '').trim().toLowerCase();
  return key && ELEARN_ICONS[key] ? key : null;
};

export const subjectIconKey = (slug?: string | null, icon?: string | null): string =>
  normaliseIconKey(icon) ?? SUBJECT_SLUG_ICONS[String(slug ?? '')] ?? 'graduation-cap';

export const contentIconKey = (icon?: string | null, fallback = 'newspaper'): string =>
  normaliseIconKey(icon) ?? fallback;

/** Rank icon used on leaderboards instead of emoji badges. */
export const leaderboardIconKey = (index: number): string => {
  const keys = ['crown', 'medal', 'medal', 'flame', 'rocket', 'star', 'target', 'award', 'sparkles', 'sprout'];
  return keys[index] ?? 'award';
};

/** Real Lucide icon renderer for any Elearn content item. */
export const ElearnIcon = ({
  name,
  size = 18,
  strokeWidth = 1.9,
  className = '',
}: {
  name?: string | null;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) => {
  const Icon = ELEARN_ICONS[String(name ?? '').trim().toLowerCase()] ?? GraduationCap;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
};
