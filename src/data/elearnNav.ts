import {
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  FileQuestion,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Newspaper,
  Settings,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react';
import { ROUTES } from '@/routes/paths';

export interface ElearnNavItem {
  to?: string;
  label: string;
  icon: LucideIcon;
  permission?: string;
  children?: ElearnNavItem[];
}

export interface ElearnPermissionDef {
  key: string;
  label: string;
  group: string;
  description: string;
  adminOnly?: boolean;
}

/** Mirrors api-elearn/src/modules/permissions/permissions.catalog.ts */
export const ELEARN_PERMISSIONS: ElearnPermissionDef[] = [
  {
    key: 'dashboard.view',
    label: 'Overview dashboard',
    group: 'Overview',
    description: 'See summary statistics, recent attempts and recent questions.',
  },
  {
    key: 'content.subjects',
    label: 'Subjects',
    group: 'Content',
    description: 'Create, edit and remove subjects and their class links.',
  },
  {
    key: 'content.lessons',
    label: 'Lessons',
    group: 'Content',
    description: 'Write, publish and manage study-note lessons.',
  },
  {
    key: 'content.videos',
    label: 'Video Lessons',
    group: 'Content',
    description: 'Add and manage video lessons and their chapters.',
  },
  {
    key: 'content.news',
    label: 'News & Tips',
    group: 'Content',
    description: 'Publish study guides and Elearn news articles.',
  },
  {
    key: 'assessments.questions',
    label: 'Question Bank & Past Questions',
    group: 'Assessments',
    description: 'Add and edit practice and past-exam questions with answers and explanations.',
  },
  {
    key: 'assessments.practice',
    label: 'Practice Sets',
    group: 'Assessments',
    description: 'Build timed CBT practice sets from the question bank.',
  },
  {
    key: 'assessments.attempts',
    label: 'Attempts & Results',
    group: 'Assessments',
    description: 'View student CBT attempts, scores and corrections.',
  },
  {
    key: 'community.qa',
    label: 'Ask & Answer',
    group: 'Community',
    description: 'Answer, accept, hide and remove pupil questions and answers.',
  },
  {
    key: 'community.leaderboard',
    label: 'Leaderboard',
    group: 'Community',
    description: 'View the XP leaderboard and top learners.',
  },
  {
    key: 'accounts.admins',
    label: 'Elearn Admins',
    group: 'Accounts',
    description: 'Create, edit, suspend and remove Elearn administrator accounts.',
    adminOnly: true,
  },
  {
    key: 'accounts.members',
    label: 'Members & Access',
    group: 'Accounts',
    description: 'Create members and assign exactly which sections each member can access.',
    adminOnly: true,
  },
  {
    key: 'accounts.students',
    label: 'Students',
    group: 'Accounts',
    description: 'View, approve, suspend and reset passwords for student accounts.',
    adminOnly: true,
  },
  {
    key: 'classes.manage',
    label: 'Classes',
    group: 'Accounts',
    description: 'Manage the JSS and SSS class levels.',
    adminOnly: true,
  },
  {
    key: 'settings.manage',
    label: 'Settings',
    group: 'System',
    description: 'Security settings, XP rules and upcoming exam milestones.',
    adminOnly: true,
  },
];

export const ELEARN_MEMBER_ASSIGNABLE_PERMISSIONS = ELEARN_PERMISSIONS.filter((p) => !p.adminOnly);

/** Sidebar structure for the Elearn console. Groups hide automatically when no child is permitted. */
export const ELEARN_NAV: ElearnNavItem[] = [
  {
    to: ROUTES.elearnConsole,
    label: 'Overview',
    icon: LayoutDashboard,
    permission: 'dashboard.view',
  },
  {
    label: 'Content',
    icon: BookOpenCheck,
    children: [
      { to: ROUTES.elearnSubjects, label: 'Subjects', icon: Layers, permission: 'content.subjects' },
      { to: ROUTES.elearnLessons, label: 'Lessons', icon: BookOpenCheck, permission: 'content.lessons' },
      { to: ROUTES.elearnVideos, label: 'Video Lessons', icon: Video, permission: 'content.videos' },
      { to: ROUTES.elearnNews, label: 'News & Tips', icon: Newspaper, permission: 'content.news' },
    ],
  },
  {
    label: 'Assessments',
    icon: GraduationCap,
    children: [
      {
        to: ROUTES.elearnQuestions,
        label: 'Question Bank',
        icon: FileQuestion,
        permission: 'assessments.questions',
      },
      {
        to: ROUTES.elearnPastQuestions,
        label: 'Past Questions',
        icon: ClipboardList,
        permission: 'assessments.questions',
      },
      {
        to: ROUTES.elearnPracticeSets,
        label: 'Practice Sets',
        icon: ListChecks,
        permission: 'assessments.practice',
      },
      {
        to: ROUTES.elearnAttempts,
        label: 'Attempts & Results',
        icon: BarChart3,
        permission: 'assessments.attempts',
      },
    ],
  },
  {
    label: 'Community',
    icon: MessageSquare,
    children: [
      { to: ROUTES.elearnQa, label: 'Ask & Answer', icon: MessageSquare, permission: 'community.qa' },
      {
        to: ROUTES.elearnLeaderboard,
        label: 'Leaderboard',
        icon: Trophy,
        permission: 'community.leaderboard',
      },
    ],
  },
  {
    label: 'Accounts',
    icon: Users,
    children: [
      { to: ROUTES.elearnAdmins, label: 'Admins', icon: ShieldCheck, permission: 'accounts.admins' },
      { to: ROUTES.elearnMembers, label: 'Members', icon: UserCog, permission: 'accounts.members' },
      { to: ROUTES.elearnStudents, label: 'Students', icon: GraduationCap, permission: 'accounts.students' },
      { to: ROUTES.elearnClasses, label: 'Classes', icon: Layers, permission: 'classes.manage' },
    ],
  },
  {
    to: ROUTES.elearnSettings,
    label: 'Settings',
    icon: Settings,
    permission: 'settings.manage',
  },
];

/** Filter the Elearn sidebar by the staff account's effective permissions. */
export const filterElearnNav = (
  items: ElearnNavItem[],
  can: (permission: string) => boolean,
): ElearnNavItem[] =>
  items.flatMap((item) => {
    if (item.children) {
      const children = filterElearnNav(item.children, can);
      if (children.length === 0) return [];
      return [{ ...item, children }];
    }
    if (item.permission && !can(item.permission)) return [];
    return [item];
  });

/** First console route this staff account can open (used for landing redirects). */
export const firstAllowedElearnPath = (
  items: ElearnNavItem[],
  can: (permission: string) => boolean,
): string | null => {
  for (const item of items) {
    if (item.children) {
      const nested = firstAllowedElearnPath(item.children, can);
      if (nested) return nested;
      continue;
    }
    if (item.to && (!item.permission || can(item.permission))) return item.to;
  }
  return null;
};
