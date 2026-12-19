export interface PageAccessInfo {
  allowed: boolean;
  locked: boolean;
  unlocked: boolean;
  unlockMinutes?: number;
  unlockExpiresAt?: string | null;
  source: 'DEFAULT' | 'ROLE' | 'USER';
  defaultAllowed: boolean;
}

export type PageAccessMap = Record<string, PageAccessInfo>;

export type SidebarTone = 'default' | 'midnight' | 'graphite' | 'ocean' | 'plum';
export type AccentTone = 'lime' | 'sky' | 'amber' | 'rose' | 'violet' | 'emerald';
export type LayoutDensity = 'comfortable' | 'compact';

export interface LayoutConfig {
  hidden: string[];
  order: string[];
  labels: Record<string, string>;
  collapsed: boolean;
  showSearch: boolean;
  brandLabel: string;
  sidebarTone: SidebarTone;
  accent: AccentTone;
  density: LayoutDensity;
  rounded: boolean;
  bannerText: string;
}

export const DEFAULT_LAYOUT: LayoutConfig = {
  hidden: [],
  order: [],
  labels: {},
  collapsed: false,
  showSearch: true,
  brandLabel: '',
  sidebarTone: 'default',
  accent: 'lime',
  density: 'comfortable',
  rounded: true,
  bannerText: '',
};

export const SIDEBAR_BG: Record<SidebarTone, string> = {
  default: '#052e1a',
  midnight: '#0f172a',
  graphite: '#1f2937',
  ocean: '#082f49',
  plum: '#2e1065',
};

export const ACCENT_HEX: Record<AccentTone, string> = {
  lime: '#b7e36b',
  sky: '#38bdf8',
  amber: '#fbbf24',
  rose: '#fb7185',
  violet: '#c4b5fd',
  emerald: '#34d399',
};
