import { ROUTES } from './paths';

// ─── Site title ───────────────────────────────────────────────────────────────

export const SITE_NAME = 'Learnwithuncletee';

/** Robots directive shared by every private / protected page. */
export const PROTECTED_ROBOTS = 'noindex, nofollow';

/**
 * Appends `| Learnwithuncletee` only when the title does not already contain
 * the site name. Keeps titles such as "About Learnwithuncletee" intact.
 */
export const withSiteName = (title: string): string => {
  const trimmed = title.trim();
  if (!trimmed) return SITE_NAME;
  return trimmed.toLowerCase().includes(SITE_NAME.toLowerCase())
    ? trimmed
    : `${trimmed} | ${SITE_NAME}`;
};

// ─── Login titles (?role=student|teacher|admin|member) ────────────────────────

export type LoginRole = 'STUDENT' | 'TEACHER' | 'ADMIN' | 'MEMBER';
export type LoginMode = 'login' | 'signup' | 'recovery';

const LOGIN_ROLE_ALIASES: Record<string, LoginRole> = {
  student: 'STUDENT',
  teacher: 'TEACHER',
  admin: 'ADMIN',
  member: 'MEMBER',
  staff: 'MEMBER',
};

export const parseLoginRole = (value: string | null | undefined): LoginRole | null => {
  if (!value) return null;
  return LOGIN_ROLE_ALIASES[value.trim().toLowerCase()] ?? null;
};

const LOGIN_ROLE_TITLES: Record<LoginRole, string> = {
  STUDENT: 'Student Login',
  TEACHER: 'Teacher Login',
  ADMIN: 'Admin Login',
  MEMBER: 'Staff Login',
};

/** Distinct `<title>` for each login mode / role tab. */
export const loginPageTitle = (mode: LoginMode, role: LoginRole): string => {
  if (mode === 'signup') return 'Create Student Account';
  if (mode === 'recovery') return 'Account Recovery';
  return LOGIN_ROLE_TITLES[role];
};

// ─── Protected route title map ────────────────────────────────────────────────

export interface ProtectedPageMeta {
  title: string;
  robots: string;
}

interface RouteTitleEntry {
  pattern: string;
  title: string;
  segments: string[];
  /** Number of literal (non-`:param`) segments, used for specificity. */
  literals: number;
}

const entry = (pattern: string, title: string): RouteTitleEntry => {
  const segments = pattern.split('/').filter(Boolean);
  return {
    pattern,
    title,
    segments,
    literals: segments.filter((segment) => !segment.startsWith(':')).length,
  };
};

/**
 * Every protected page title, most-specific patterns included. Matching is
 * segment-aware longest-prefix: a full pattern match beats a prefix match, and
 * more literal segments beat fewer. Unknown dashboard URLs fall back to the
 * portal title below.
 */
const PROTECTED_ROUTE_TITLES: RouteTitleEntry[] = [
  // Portal chooser + desktop hand-off
  entry(ROUTES.dashboard, 'Choose a Portal'),
  entry(ROUTES.ownerLogin, 'Owner Access'),
  entry(ROUTES.ownerDashboard, 'Owner Console'),
  entry(ROUTES.ownerSiteControl, 'Owner Site Control'),
  entry(ROUTES.ownerAccounts, 'Owner Account Control'),
  entry(ROUTES.ownerAccess, 'Owner Access Matrix'),
  entry(ROUTES.ownerLayoutStudio, 'Owner Layout Studio'),
  entry(ROUTES.ownerLocks, 'Owner Locks & Gates'),
  entry(ROUTES.ownerNotifications, 'Owner Notifications'),
  entry(ROUTES.ownerSecurity, 'Owner Security'),
  entry(ROUTES.ownerAudit, 'Owner Audit Trail'),
  entry(ROUTES.connectDesktop, 'Connect Desktop App'),

  // Student portal
  entry(ROUTES.studentDashboard, 'Student Dashboard'),
  entry(ROUTES.studentFees, 'Student Fees'),
  entry(ROUTES.studentResults, 'Student Results'),
  entry(ROUTES.studentResultNotification, 'Student Result Notification'),
  entry(ROUTES.studentResultReport, 'Student Exam Report'),
  entry(ROUTES.studentResultDetail, 'Student Result Details'),
  entry(ROUTES.studentAssignments, 'Student Assignments'),
  entry(ROUTES.studentVirtualClass, 'Student Virtual Class'),
  entry(ROUTES.studentMaterials, 'Student Materials'),
  entry(ROUTES.studentConduct, 'Student Conduct'),
  entry(ROUTES.studentTransactions, 'My Transactions'),
  entry(ROUTES.studentUncleTeepedia, 'Student UncleTeepedia'),
  entry('/dashboard/student/uncleteepedia/:sessionId', 'Student UncleTeepedia Session'),

  // Teacher portal
  entry(ROUTES.teacherDashboard, 'Teacher Dashboard'),
  entry(ROUTES.teacherAttendance, 'Teacher Attendance'),
  entry(ROUTES.teacherAssignments, 'Teacher Assignments'),
  entry(ROUTES.teacherResults, 'Teacher Results'),
  entry(ROUTES.teacherResultsNotification, 'Teacher Result Notification'),
  entry(ROUTES.teacherClasses, 'Assigned Courses'),
  entry('/dashboard/teacher/courses/questions', 'Course Questions'),
  entry(ROUTES.teacherExamPreview, 'Preview Exam'),
  entry(ROUTES.teacherPrincipalComments, 'Teacher Principal Comments'),
  entry(ROUTES.teacherClassTeacherComments, 'Class Teacher Remarks'),

  // Admin portal
  entry(ROUTES.adminDashboard, 'Admin Dashboard'),
  entry(ROUTES.adminMembersList, 'Member Directory'),
  entry(ROUTES.adminMembers, 'Admin Members'),
  entry(ROUTES.adminStudents, 'Admin Students'),
  entry(ROUTES.adminTeacherStatuses, 'Teacher Statuses'),
  entry(ROUTES.adminTeachers, 'Admin Teachers'),
  entry(ROUTES.adminAdmissions, 'Admin Admissions'),
  entry(ROUTES.adminAttendance, 'Admin Attendance'),
  entry(ROUTES.adminFees, 'Admin Fees & Payments'),
  entry(ROUTES.adminFinance, 'Payments & Transactions'),
  entry(ROUTES.adminFinanceExpenditures, 'Expenditures'),
  entry(ROUTES.adminFinanceReports, 'Financial Reports'),
  entry(ROUTES.adminFinanceSettings, 'Finance Settings'),
  entry(ROUTES.adminFeeNotices, 'Fee Notifications'),
  entry(ROUTES.adminCalendar, 'School Calendar'),
  entry(ROUTES.adminResults, 'Admin Results'),
  entry(ROUTES.adminResultsNotification, 'Admin Results Notification'),
  entry(ROUTES.adminPPTMarker, 'OMR Marker'),
  entry(ROUTES.adminAssignments, 'Admin Assignments'),
  entry(ROUTES.adminVirtualClass, 'Admin Virtual Classes'),
  entry(ROUTES.adminNewsPreview, 'News Preview'),
  entry(ROUTES.adminNews, 'Admin News & Events'),
  entry(ROUTES.adminMaterials, 'Admin Materials'),
  entry(ROUTES.adminFormPreview, 'Form Preview'),
  entry(ROUTES.adminFormResponses, 'Form Responses'),
  entry(ROUTES.adminForms, 'Admin Forms'),
  entry(ROUTES.adminAllExams, 'All Exams'),
  entry(ROUTES.adminAllSubjects, 'All Subjects'),
  entry(ROUTES.adminAllQuestions, 'All Questions'),
  entry(ROUTES.adminQuestionBank, 'Question Bank'),
  entry(ROUTES.adminCombinations, 'All Combinations'),
  entry(ROUTES.adminDeployments, 'All Deployments'),
  entry(ROUTES.adminDeploymentSecurity, 'Deployment Security'),
  entry(ROUTES.adminExamResultsOffline, 'Offline Exam Results'),
  entry(ROUTES.adminExamResults, 'Exam Results'),
  entry(ROUTES.adminSessionsOffline, 'Offline Exam Sessions'),
  entry(ROUTES.adminSessionsOnline, 'Exam Sessions'),
  entry(ROUTES.adminSessionDetail, 'Exam Session Details'),
  entry('/dashboard/admin/exams/:classId/:examId/:subjectId', 'Exam Questions'),
  entry('/dashboard/admin/exams/:classId/:examId', 'Exam Subjects'),
  entry('/dashboard/admin/exams/:classId', 'Class Exams'),
  entry(ROUTES.adminExams, 'Exam & Test'),
  entry(ROUTES.adminWebsitePages, 'Website Pages'),
  entry('/dashboard/admin/website/:section', 'Website Section'),
  entry(ROUTES.adminWebsite, 'Website Management'),
  entry(ROUTES.adminSettings, 'Settings'),
  entry(ROUTES.adminCustomization, 'Customization'),
  entry(ROUTES.adminAuditLog, 'Audit Log'),
  entry(ROUTES.adminResultGenerator, 'Result Generator'),
  entry(ROUTES.adminPrincipalComments, 'Admin Principal Comments'),
  entry(ROUTES.adminUncleTeepedia, 'Admin UncleTeepedia'),
  entry('/dashboard/admin/uncleteepedia/:id', 'UncleTeepedia Detail'),

  // Exam / form flows (public entry points, private pages)
  entry(ROUTES.examDashboard, 'Examination Portal'),
  entry(ROUTES.examination, 'Examination'),
  entry(ROUTES.examinationRoom, 'Examination Room'),
  entry(ROUTES.formPublic, 'School Form'),
  entry(ROUTES.formSuccess, 'Form Submitted'),
  entry('/form', 'School Form'),
  entry('/site-preview', 'Site Preview'),

  // Live show + website preview (private, never indexed)
  entry('/uncle-teepedia/watch/:id', 'UncleTeepedia Live'),
  entry('/site-preview/:key', 'Site Preview'),

  // Elearn console (wired to api-elearn)
  entry(ROUTES.elearnStaffLogin, 'Elearn Staff Sign In'),
  entry(ROUTES.elearnConsole, 'Elearn Admin'),
  entry(ROUTES.elearnSubjects, 'Elearn Subjects'),
  entry(ROUTES.elearnTopics, 'Elearn Topics'),
  entry(ROUTES.elearnLessons, 'Elearn Lessons'),
  entry(ROUTES.elearnVideos, 'Elearn Video Lessons'),
  entry(ROUTES.elearnNews, 'Elearn News & Tips'),
  entry(ROUTES.elearnQuestions, 'Elearn Question Bank'),
  entry(`${ROUTES.elearnQuestions}/:examTypeId/:yearId/:subjectSlug/questions`, 'Elearn Question Bank'),
  entry(`${ROUTES.elearnQuestions}/:examTypeId/:yearId/:subjectSlug/shared`, 'Elearn Shared Questions'),
  entry(`${ROUTES.elearnQuestions}/:examTypeId/:yearId/:subjectSlug/scan`, 'Elearn AI Question Scanner'),
  entry(ROUTES.elearnPracticeSets, 'Elearn Practice Sets'),
  entry(ROUTES.elearnAttempts, 'Elearn Attempts & Results'),
  entry(ROUTES.elearnQa, 'Elearn Ask & Answer'),
  entry(ROUTES.elearnLeaderboard, 'Elearn Leaderboard'),
  entry(ROUTES.elearnAdmins, 'Elearn Admins'),
  entry(ROUTES.elearnMembers, 'Elearn Members'),
  entry(ROUTES.elearnStudents, 'Elearn Students'),
  entry(ROUTES.elearnSettings, 'Elearn Settings'),
];

const normalisePath = (pathname: string): string => {
  const path = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return path || '/';
};

const segmentMatches = (pattern: string, actual: string): boolean =>
  pattern.startsWith(':') ? actual.length > 0 : pattern === actual;

/** Sensible fallback when no explicit route title matches. */
const fallbackDashboardTitle = (pathname: string): string => {
  if (pathname.startsWith('/dashboard/student')) return 'Student Dashboard';
  if (pathname.startsWith('/dashboard/teacher')) return 'Teacher Dashboard';
  if (pathname.startsWith('/dashboard/admin')) return 'Admin Dashboard';
  return 'Choose a Portal';
};

/**
 * Resolves the central protected-page metadata for a pathname.
 * Returns `null` for public marketing pages.
 */
export const resolveProtectedPageMeta = (pathname: string): ProtectedPageMeta | null => {
  const path = normalisePath(pathname);
  const actualSegments = path.split('/').filter(Boolean);

  let best: { entry: RouteTitleEntry; full: boolean } | null = null;

  for (const candidate of PROTECTED_ROUTE_TITLES) {
    if (candidate.segments.length > actualSegments.length) continue;

    let matched = true;
    for (let i = 0; i < candidate.segments.length; i += 1) {
      if (!segmentMatches(candidate.segments[i], actualSegments[i])) {
        matched = false;
        break;
      }
    }
    if (!matched) continue;

    const full = candidate.segments.length === actualSegments.length;
    if (
      !best ||
      (full && !best.full) ||
      (full === best.full &&
        (candidate.literals > best.entry.literals ||
          (candidate.literals === best.entry.literals &&
            candidate.segments.length > best.entry.segments.length)))
    ) {
      best = { entry: candidate, full };
    }
  }

  if (best) return { title: best.entry.title, robots: PROTECTED_ROBOTS };

  if (path === ROUTES.dashboard || path.startsWith(`${ROUTES.dashboard}/`)) {
    return { title: fallbackDashboardTitle(path), robots: PROTECTED_ROBOTS };
  }

  return null;
};

/** True for every route that must never be indexed (including /login). */
export const isPrivatePath = (pathname: string): boolean => {
  const path = normalisePath(pathname);
  if (path === ROUTES.login) return true;
  if (resolveProtectedPageMeta(path)) return true;
  // Bare entry points without an id still belong to private flows.
  return path === '/examination' || path === '/form';
};

/** Role fallback used by the dashboard shell when no title entry matches. */
export const dashboardFallbackTitle = (role: 'student' | 'teacher' | 'admin' | 'member'): string => {
  if (role === 'student') return 'Student Dashboard';
  if (role === 'teacher') return 'Teacher Dashboard';
  return 'Admin Dashboard';
};
