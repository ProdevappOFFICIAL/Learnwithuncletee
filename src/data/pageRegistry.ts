/**
 * Frontend mirror of the backend owner page registry. Keys must match
 * `api/src/modules/owner/page-registry.ts` — the owner access matrix and the
 * dashboard sidebar both read these pageKeys.
 */
export type PagePortal = 'ADMIN' | 'STUDENT' | 'TEACHER';

export interface WebPageDefinition {
  pageKey: string;
  portal: PagePortal;
  group: string;
  label: string;
  path: string;
  defaultRoles: string[];
  sensitive?: boolean;
}

const page = (
  pageKey: string,
  portal: PagePortal,
  group: string,
  label: string,
  path: string,
  defaultRoles: string[],
  sensitive = false,
): WebPageDefinition => ({ pageKey, portal, group, label, path, defaultRoles, sensitive });

const ADMIN = ['ADMIN'];
const ADMIN_MEMBER = ['ADMIN', 'MEMBER'];
const STUDENT = ['STUDENT', 'PARENT'];
const TEACHER = ['TEACHER'];

export const PAGE_REGISTRY: WebPageDefinition[] = [
  page('admin.dashboard', 'ADMIN', 'Overview', 'Dashboard', '/dashboard/admin', ADMIN_MEMBER),
  page('admin.students', 'ADMIN', 'People', 'Students', '/dashboard/admin/students', ADMIN, true),
  page('admin.teachers', 'ADMIN', 'People', 'Teachers', '/dashboard/admin/teachers', ADMIN),
  page('admin.teacher-statuses', 'ADMIN', 'People', 'Teacher Statuses', '/dashboard/admin/teachers/statuses', ADMIN),
  page('admin.members', 'ADMIN', 'People', 'Members', '/dashboard/admin/members', ADMIN, true),
  page('admin.members-list', 'ADMIN', 'People', 'Members Directory', '/dashboard/admin/members/list', ADMIN),
  page('admin.members-reset-password', 'ADMIN', 'People', 'Reset Password', '/dashboard/admin/members/reset-password', ADMIN),
  page('admin.enquiries', 'ADMIN', 'Communication', 'Enquiries', '/dashboard/admin/enquiries', ADMIN),
  page('admin.admissions', 'ADMIN', 'People', 'Admissions', '/dashboard/admin/admissions', ADMIN, true),
  page('admin.attendance', 'ADMIN', 'Academics', 'Attendance', '/dashboard/admin/attendance', ADMIN_MEMBER),
  page('admin.fees', 'ADMIN', 'Finance', 'Fees', '/dashboard/admin/fees', ADMIN, true),
  page('admin.finance.payments', 'ADMIN', 'Finance', 'Payments & Transactions', '/dashboard/admin/finance', ADMIN_MEMBER, true),
  page('admin.finance.expenditures', 'ADMIN', 'Finance', 'Expenditures', '/dashboard/admin/finance/expenditures', ADMIN, true),
  page('admin.finance.reports', 'ADMIN', 'Finance', 'Financial Reports', '/dashboard/admin/finance/reports', ADMIN, true),
  page('admin.finance.settings', 'ADMIN', 'Finance', 'Finance Settings', '/dashboard/admin/finance/settings', ADMIN, true),
  page('admin.finance.notices', 'ADMIN', 'Finance', 'Fee Notifications', '/dashboard/admin/finance/notices', ADMIN, true),
  page('admin.calendar', 'ADMIN', 'Settings', 'School Calendar', '/dashboard/admin/calendar', ADMIN),
  page('admin.results', 'ADMIN', 'Exams & Results', 'Results', '/dashboard/admin/results', ADMIN, true),
  page('admin.results-notification', 'ADMIN', 'Exams & Results', 'Results Notification', '/dashboard/admin/results-notification', ADMIN),
  page('admin.result-generator', 'ADMIN', 'Exams & Results', 'Result Generator', '/dashboard/admin/result-generator', ADMIN),
  page('admin.ppt-marker', 'ADMIN', 'Exams & Results', 'OMR Marker', '/dashboard/admin/ppt-marker', ADMIN),
  page('admin.principal-comments', 'ADMIN', 'Exams & Results', 'Principal Comments', '/dashboard/admin/principal-comments', ADMIN),
  page('admin.assignments', 'ADMIN', 'Academics', 'Assignments', '/dashboard/admin/assignments', ADMIN),
  page('admin.virtual-class', 'ADMIN', 'Academics', 'Virtual Classes', '/dashboard/admin/virtual-class', ADMIN),
  page('admin.news', 'ADMIN', 'Communication', 'News & Events', '/dashboard/admin/news', ADMIN),
  page('admin.news-preview', 'ADMIN', 'Communication', 'News Preview', '/dashboard/admin/news/preview', ADMIN),
  page('admin.materials', 'ADMIN', 'Academics', 'Materials', '/dashboard/admin/materials', ADMIN),
  page('admin.forms', 'ADMIN', 'Communication', 'Forms', '/dashboard/admin/forms', ADMIN),
  page('admin.forms-preview', 'ADMIN', 'Communication', 'Form Preview', '/dashboard/admin/forms/preview', ADMIN),
  page('admin.forms-responses', 'ADMIN', 'Communication', 'Form Responses', '/dashboard/admin/forms/responses', ADMIN),
  page('admin.exams', 'ADMIN', 'Exams & Results', 'Exam Classes', '/dashboard/admin/exams', ADMIN),
  page('admin.exams-all', 'ADMIN', 'Exams & Results', 'All Exams', '/dashboard/admin/exams/all', ADMIN),
  page('admin.exams-subjects', 'ADMIN', 'Exams & Results', 'All Subjects', '/dashboard/admin/exams/subjects', ADMIN),
  page('admin.exams-questions', 'ADMIN', 'Exams & Results', 'All Questions', '/dashboard/admin/exams/questions', ADMIN),
  page('admin.exams-question-bank', 'ADMIN', 'Exams & Results', 'Question Bank', '/dashboard/admin/exams/question-bank', ADMIN),
  page('admin.exams-combinations', 'ADMIN', 'Exams & Results', 'All Combinations', '/dashboard/admin/exams/combinations', ADMIN),
  page('admin.exams-deployments', 'ADMIN', 'Exams & Results', 'All Deployments', '/dashboard/admin/exams/deployments', ADMIN),
  page('admin.exams-deployment-security', 'ADMIN', 'Exams & Results', 'Deployment Security', '/dashboard/admin/exams/deployment-security', ADMIN, true),
  page('admin.exams-results-online', 'ADMIN', 'Exams & Results', 'Online Exam Results', '/dashboard/admin/exams/results', ADMIN, true),
  page('admin.exams-results-offline', 'ADMIN', 'Exams & Results', 'Offline Exam Results', '/dashboard/admin/exams/results/offline', ADMIN, true),
  page('admin.exams-sessions-online', 'ADMIN', 'Exams & Results', 'Online Exam Sessions', '/dashboard/admin/exams/sessions', ADMIN),
  page('admin.exams-sessions-offline', 'ADMIN', 'Exams & Results', 'Offline Exam Sessions', '/dashboard/admin/exams/sessions/offline', ADMIN),
  page('admin.exams-session-detail', 'ADMIN', 'Exams & Results', 'Exam Session Detail', '/dashboard/admin/exams/sessions/:mode/:id', ADMIN),
  page('admin.exams-class', 'ADMIN', 'Exams & Results', 'Class Exams', '/dashboard/admin/exams/:classId', ADMIN),
  page('admin.exams-subject', 'ADMIN', 'Exams & Results', 'Exam Subjects', '/dashboard/admin/exams/:classId/:examId', ADMIN),
  page('admin.exams-questions-detail', 'ADMIN', 'Exams & Results', 'Subject Questions', '/dashboard/admin/exams/:classId/:examId/:subjectId', ADMIN),
  page('admin.website', 'ADMIN', 'Website', 'Website', '/dashboard/admin/website', ADMIN),
  page('admin.website-pages', 'ADMIN', 'Website', 'Website Pages', '/dashboard/admin/website/pages', ADMIN),
  page('admin.website-section', 'ADMIN', 'Website', 'Website Section', '/dashboard/admin/website/:section', ADMIN),
  page('admin.customization', 'ADMIN', 'Website', 'Customization', '/dashboard/admin/customization', ADMIN),
  page('admin.settings', 'ADMIN', 'Settings', 'General Settings', '/dashboard/admin/settings', ADMIN, true),
  page('admin.audit-log', 'ADMIN', 'Settings', 'Audit Log', '/dashboard/admin/audit-log', ADMIN, true),
  page('admin.uncleteepedia', 'ADMIN', 'Academics', 'UncleTeepedia', '/dashboard/admin/uncleteepedia', ADMIN),
  page('admin.uncleteepedia-detail', 'ADMIN', 'Academics', 'UncleTeepedia Detail', '/dashboard/admin/uncleteepedia/:id', ADMIN),

  page('student.dashboard', 'STUDENT', 'Overview', 'Student Dashboard', '/dashboard/student', STUDENT),
  page('student.examinations', 'STUDENT', 'Academics', 'Examinations', '/examination', STUDENT),
  page('student.uncleteepedia', 'STUDENT', 'Academics', 'UncleTeepedia', '/dashboard/student/uncleteepedia', STUDENT),
  page('student.uncleteepedia-play', 'STUDENT', 'Academics', 'UncleTeepedia Play', '/dashboard/student/uncleteepedia/:sessionId', STUDENT),
  page('student.results', 'STUDENT', 'Academics', 'Results', '/dashboard/student/results', STUDENT),
  page('student.result-detail', 'STUDENT', 'Academics', 'Result Details', '/dashboard/student/results/:origin/:id', STUDENT),
  page('student.exam-report', 'STUDENT', 'Academics', 'Exam Report', '/dashboard/student/results/:origin/:id/report', STUDENT),
  page('student.result-notification', 'STUDENT', 'Academics', 'Result Notification', '/dashboard/student/result-notification', STUDENT),
  page('student.assignments', 'STUDENT', 'Academics', 'Assignments', '/dashboard/student/assignments', STUDENT),
  page('student.virtual-class', 'STUDENT', 'Academics', 'Virtual Class', '/dashboard/student/virtual-class', STUDENT),
  page('student.materials', 'STUDENT', 'Academics', 'Materials', '/dashboard/student/materials', STUDENT),
  page('student.material-view', 'STUDENT', 'Academics', 'Material Viewer', '/dashboard/student/materials/:id', STUDENT),
  page('student.conduct', 'STUDENT', 'Records', 'Conduct', '/dashboard/student/conduct', STUDENT),
  page('student.transactions', 'STUDENT', 'Finance', 'My Transactions', '/dashboard/student/transactions', STUDENT, true),
  page('student.fees', 'STUDENT', 'Finance', 'Fees', '/dashboard/student/fees', STUDENT, true),

  page('teacher.dashboard', 'TEACHER', 'Overview', 'Teacher Dashboard', '/dashboard/teacher', TEACHER),
  page('teacher.attendance', 'TEACHER', 'Academics', 'Attendance', '/dashboard/teacher/attendance', TEACHER),
  page('teacher.assignments', 'TEACHER', 'Academics', 'Assignments', '/dashboard/teacher/assignments', TEACHER),
  page('teacher.results', 'TEACHER', 'Exams & Results', 'Results', '/dashboard/teacher/results', TEACHER),
  page('teacher.results-notification', 'TEACHER', 'Exams & Results', 'Result Notification', '/dashboard/teacher/results-notification', TEACHER),
  page('teacher.classes', 'TEACHER', 'Academics', 'Assigned Courses', '/dashboard/teacher/classes', TEACHER),
  page('teacher.course-questions', 'TEACHER', 'Academics', 'Course Questions', '/dashboard/teacher/courses/questions', TEACHER),
  page('teacher.principal-comments', 'TEACHER', 'Exams & Results', 'Principal Comments', '/dashboard/teacher/principal-comments', TEACHER),
  page('teacher.class-teacher-comments', 'TEACHER', 'Exams & Results', 'Class Teacher Remarks', '/dashboard/teacher/class-teacher-comments', TEACHER),
];

export const PAGE_BY_KEY = new Map(PAGE_REGISTRY.map((p) => [p.pageKey, p]));

export const portalForRole = (role: string): PagePortal | null => {
  if (role === 'ADMIN' || role === 'MEMBER') return 'ADMIN';
  if (role === 'TEACHER') return 'TEACHER';
  if (role === 'STUDENT' || role === 'PARENT') return 'STUDENT';
  return null;
};

export const matchPathPattern = (pattern: string, pathname: string): boolean => {
  const p = pattern.split('/').filter(Boolean);
  const u = String(pathname || '').split('?')[0].split('/').filter(Boolean);
  if (p.length !== u.length) return false;
  return p.every((seg, i) => seg.startsWith(':') || seg === u[i]);
};

/** Resolve the most specific pageKey for a dashboard/exam pathname. */
export const pageKeyForPath = (pathname: string): string | null => {
  let best: WebPageDefinition | null = null;
  let bestScore = -1;
  for (const def of PAGE_REGISTRY) {
    if (!matchPathPattern(def.path, pathname)) continue;
    const literals = def.path.split('/').filter((s) => s && !s.startsWith(':')).length;
    const score = literals * 100 + def.path.length;
    if (score > bestScore) {
      best = def;
      bestScore = score;
    }
  }
  return best?.pageKey ?? null;
};

export const pageLabelOf = (pageKey: string | null | undefined): string => {
  if (!pageKey) return 'This page';
  if (pageKey === '__login__') return 'Sign-in verification';
  return PAGE_BY_KEY.get(pageKey)?.label ?? pageKey;
};
