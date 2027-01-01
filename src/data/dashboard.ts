import {
  BadgeCheck,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  Cloud,
  CloudOff,
  Cog,
  FileBarChart2,
  FileQuestion,
  FileText,
  GraduationCap,
  IdCard,
  KeyRound,
  Layers,
  Mail,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  MonitorPlay,
  Newspaper,
  Palette,
  Presentation,
  Rocket,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { ROUTES } from "@/routes/paths";

export type DashboardRole = "student" | "teacher" | "admin" | "member";

export interface DashboardNavItem {
  /** Route path. Omitted for pure toggle groups that only expand/collapse. */
  to?: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
  /** Permission key required to see this item. Undefined = visible to the role. */
  permission?: string;
  /** Principal-only entries stay hidden for ordinary staff. */
  requiresPrincipal?: boolean;
  /** Class-teacher entries stay hidden unless a class is attached to the status. */
  requiresClassTeacher?: boolean;
  /** Bursar-only entries stay hidden for ordinary member accounts. */
  requiresBursar?: boolean;
  /** Nested children — rendered as a collapsible subgroup. */
  children?: DashboardNavItem[];
}

/**
 * Member accounts see a sidebar generated from their effective member access.
 * Baseline: BURSAR adds Payments & Transactions, SECRETARY adds Attendance;
 * both get the union, no/unsupported status gets Dashboard only. When the
 * owner's page-access overrides are supplied they win over the baseline.
 */
export const memberNavFor = (
  access?: { keys?: string[] } | null,
  pageAccess?: Record<string, { allowed?: boolean } | undefined> | null,
): DashboardNavItem[] => {
  const keys = access?.keys ?? [];
  const canSee = (pageKey: string, baseline: boolean) => {
    const info = pageAccess?.[pageKey];
    return info ? info.allowed === true : baseline;
  };
  const items: DashboardNavItem[] = [];
  if (canSee("admin.dashboard", true)) {
    items.push({ to: ROUTES.adminDashboard, label: "Dashboard", icon: LayoutDashboard });
  }
  items.push({ to: ROUTES.memberCalendar, label: "Calendar", icon: CalendarDays });
  if (canSee("admin.attendance", keys.includes("SECRETARY"))) {
    items.push({ to: ROUTES.adminAttendance, label: "Attendance", icon: MapPin });
  }
  if (canSee("admin.enquiries", keys.includes("SECRETARY"))) {
    items.push({ to: ROUTES.adminEnquiries, label: "Enquiries", icon: Mail });
  }
  if (canSee("admin.finance.payments", keys.includes("BURSAR"))) {
    items.push({ to: ROUTES.adminFinance, label: "Payments & Transactions", icon: Wallet });
  }
  return items;
};

/** Legacy default (Dashboard only) kept for any non-status-aware consumer. */
export const memberNav: DashboardNavItem[] = memberNavFor(null);

export const studentNav: DashboardNavItem[] = [
  { to: ROUTES.studentDashboard, label: "Dashboard", icon: LayoutDashboard },
  { to: ROUTES.studentCalendar, label: "Calendar", icon: CalendarDays },
  /* {
    to: ROUTES.studentFees,
    label: "Fees",
    icon: Wallet,
    badge: "Due",
    permission: "fees.read",
  },*/
  {
    to: ROUTES.examDashboard,
    label: "Examinations",
    icon: ScrollText,
  },
  {
    to: ROUTES.studentUncleTeepedia,
    label: "UncleTeepedia",
    icon: Trophy,
    permission: "uncleteepedia.read",
  },
  {
    to: ROUTES.studentResults,
    label: "Results",
    icon: FileBarChart2,
    permission: "results.read",
  },
  {
    to: ROUTES.studentResultNotification,
    label: "Result Notification",
    icon: ClipboardList,
    permission: "results.read",
  },
  {
    to: ROUTES.studentAssignments,
    label: "Assignments",
    icon: ClipboardList,
    badge: "",
    permission: "assignments.read",
  },
  {
    to: ROUTES.studentVirtualClass,
    label: "Virtual Class",
    icon: Video,
    permission: "virtual.read",
  },
  {
    to: ROUTES.studentMaterials,
    label: "Materials",
    icon: FileText,
    permission: "materials.read",
  },
  {
    to: ROUTES.studentConduct,
    label: "Conduct",
    icon: ShieldAlert,
    permission: "discipline.read",
  },
  {
    to: ROUTES.studentTransactions,
    label: "My Transactions",
    icon: Wallet,
    permission: "fees.read",
  },
];

export const teacherNav: DashboardNavItem[] = [
  { to: ROUTES.teacherDashboard, label: "Dashboard", icon: LayoutDashboard },
  { to: ROUTES.teacherCalendar, label: "Calendar", icon: CalendarDays },

  {
    to: ROUTES.teacherResultsNotification,
    label: "Result Notification",
    icon: FileBarChart2,
    permission: "results.write",
  },

  {
    to: ROUTES.teacherAttendance,
    label: "Attendance",
    icon: MapPin,
    permission: "attendance.write",
  },

  {
    to: ROUTES.teacherClasses,
    label: "Assigned Courses",
    icon: Users,
    permission: "students.read",
    children: [
      {
        to: ROUTES.teacherAssignments,
        label: "Assignments",
        icon: BookOpenCheck,
        badge: "",
        permission: "assignments.read",
      },
    ],
  },
  {
    to: ROUTES.teacherPrincipalComments,
    label: "Principal Comments",
    icon: MessageSquare,
    permission: "results.write",
    requiresPrincipal: true,
  },
  {
    to: ROUTES.teacherClassTeacherComments,
    label: "Class Teacher Remarks",
    icon: MessageSquare,
    permission: "results.write",
    requiresClassTeacher: true,
  },
  /* {
        to: ROUTES.teacherResults,
        label: "Results",
        icon: GraduationCap,

        permission: "results.read",
      },*/
];

export const adminNav: DashboardNavItem[] = [
  { to: ROUTES.adminDashboard, label: "Dashboard", icon: LayoutDashboard },
  {
    to: ROUTES.adminUncleTeepedia,
    label: "UncleTeepedia",
    icon: Trophy,
    permission: "uncleteepedia.read",
  },
  {
    label: "Members",
    icon: Users,
    to: ROUTES.adminMembers,
    children: [
      {
        to: ROUTES.adminStudents,
        label: "Students",
        icon: Users,
        permission: "students.read",
      },
      {
        to: ROUTES.adminTeachers,
        label: "Teachers",
        icon: UserCog,
        permission: "teachers.read",
        children: [
          {
            to: ROUTES.adminTeachers,
            label: "Directory",
            icon: UserCog,
            permission: "teachers.read",
          },
          {
            to: ROUTES.adminTeacherStatuses,
            label: "Statuses",
            icon: BadgeCheck,
            permission: "settings.read",
          },
        ],
      },
      {
        to: ROUTES.adminMembersList,
        label: "Members",
        icon: IdCard,
        permission: "users.write",
      },
      {
        to: ROUTES.adminMembersResetPassword,
        label: "Reset Password",
        icon: KeyRound,
        permission: "users.write",
      },
      // The add-student form + approvals queue live on the Students page.
      //    { to: ROUTES.adminStudents, label: 'Add Member', icon: UserPlus, permission: 'students.write' },
    ],
  },
 /* {
    to: ROUTES.adminAdmissions,
    label: "Admissions",
    icon: ClipboardList,
    badge: "24",
    permission: "admissions.read",
  },*/
  {
    to: ROUTES.adminAttendance,
    label: "Attendance",
    icon: MapPin,
    permission: "attendance.read",
  },
  {
    to: ROUTES.adminFinance,
    label: "Payments & Transactions",
    icon: Wallet,
    permission: "finance.read",
  },
  /* {
    to: ROUTES.adminFees,
    label: "Fees & Payments",
    icon: CreditCard,
    permission: "fees.read",
  },
  */

  {
    to: ROUTES.adminAssignments,
    label: "Assignments",
    icon: BookOpenCheck,
    permission: "assignments.read",
  },
  {
    to: ROUTES.adminVirtualClass,
    label: "Virtual Classes",
    icon: Video,
    permission: "virtual.read",
  },
  {
    to: ROUTES.adminNews,
    label: "News & Events",
    icon: Newspaper,
    permission: "news.read",
  },
  {
    to: ROUTES.adminMaterials,
    label: "Materials",
    icon: FileText,
    permission: "materials.read",
  },
  {
    to: ROUTES.adminEnquiries,
    label: "Enquiries",
    icon: Mail,
    permission: "enquiries.read",
  },
  {
    label: "Forms",
    icon: ScrollText,
    to: ROUTES.adminForms,
    permission: "forms.read",
    children: [
      {
        to: ROUTES.adminForms,
        label: "Manage",
        icon: FileText,
        permission: "forms.read",
      },
      {
        to: ROUTES.adminFormResponses,
        label: "Responses",
        icon: ClipboardList,
        permission: "forms.read",
      },
    ],
  },
  {
    to: ROUTES.adminResults,
    label: "Results",
    icon: FileBarChart2,
    permission: "results.read",
  },
  {
    to: ROUTES.adminPPTMarker,
    label: "OMR Marker",
    icon: Presentation,
    permission: "results.read",
  },
  {
    to: ROUTES.adminResultGenerator,
    label: "Result Generator",
    icon: Presentation,
    permission: "results.read",
  },
  {
    to: ROUTES.adminResultsNotification,
    label: "Results Notification",
    icon: ClipboardList,
    permission: "settings.write",
  },
  {
    to: ROUTES.adminPrincipalComments,
    label: "Principal Comments",
    icon: MessageSquare,
    permission: "results.write",
    requiresPrincipal: true,
  },
  {
    label: "Exam & Test",
    icon: GraduationCap,
    to: ROUTES.adminExams,
    children: [
      {
        to: ROUTES.adminExams,
        label: "Classes",
        icon: Users,
        permission: "results.read",
        children: [
          {
            to: ROUTES.adminAllExams,
            label: "All Exams",
            icon: FileText,
            permission: "results.read",
          },
          {
            to: ROUTES.adminAllSubjects,
            label: "All Subjects",
            icon: BookOpenCheck,
            permission: "results.read",
          },
          {
            to: ROUTES.adminAllQuestions,
            label: "All Questions",
            icon: FileQuestion,
            permission: "results.read",
          },
          {
            to: ROUTES.adminQuestionBank,
            label: "Question Bank",
            icon: ClipboardList,
            permission: "results.read",
          },
          {
            to: ROUTES.adminCombinations,
            label: "All Combinations",
            icon: Layers,
            permission: "results.read",
          },
          {
            to: ROUTES.adminDeployments,
            label: "All Deployments",
            icon: Rocket,
            permission: "results.read",
          },
          {
            to: ROUTES.adminDeploymentSecurity,
            label: "Deployment Security",
            icon: ShieldCheck,
            permission: "results.read",
          },
          {
            to: ROUTES.adminExamResults,
            label: "All Results",
            icon: FileBarChart2,
            permission: "results.read",
            children: [
              {
                to: ROUTES.adminExamResults,
                label: "Online",
                icon: Cloud,
                permission: "results.read",
              },
              {
                to: ROUTES.adminExamResultsOffline,
                label: "Offline",
                icon: CloudOff,
                permission: "results.read",
              },
            ],
          },
          {
            to: ROUTES.adminSessionsOnline,
            label: "Sessions",
            icon: MonitorPlay,
            permission: "results.read",
            children: [
              {
                to: ROUTES.adminSessionsOnline,
                label: "Online",
                icon: Cloud,
                permission: "results.read",
              },
              {
                to: ROUTES.adminSessionsOffline,
                label: "Offline",
                icon: CloudOff,
                permission: "results.read",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    to: ROUTES.adminCustomization,
    label: "Customization",
    icon: Palette,
    permission: "settings.write",
  },
  {
    label: "Settings",
    icon: Settings,
    to: ROUTES.adminSettings,
    children: [
      {
        to: ROUTES.adminSettings,
        label: "General",
        icon: Cog,
        permission: "settings.read",
      },
      {
        to: ROUTES.adminCalendar,
        label: "School Calendar",
        icon: CalendarDays,
        permission: "settings.read",
      },
      {
        to: ROUTES.adminAuditLog,
        label: "Audit Log",
        icon: ScrollText,
        permission: "settings.read",
      },
      /*  {
        label: "Website Management",
        icon: Globe,
        to: ROUTES.adminWebsite,
        children: [
          {
            to: "/dashboard/admin/website/banner",
            label: "Banner Image",
            icon: ImageIcon,
            permission: "settings.read",
          },
          {
            to: "/dashboard/admin/website/information",
            label: "Information",
            icon: Info,
            permission: "settings.read",
          },
          {
            label: "Pages",
            icon: LayoutTemplate,
            to: ROUTES.adminWebsitePages,
            children: [
              {
                to: "/dashboard/admin/website/home",
                label: "Home Page",
                icon: Home,
                permission: "settings.read",
              },
              {
                to: "/dashboard/admin/website/about",
                label: "About Page",
                icon: FileText,
                permission: "settings.read",
              },
              {
                to: "/dashboard/admin/website/gallery",
                label: "Gallery Page",
                icon: ImageIcon,
                permission: "settings.read",
              },
              {
                to: "/dashboard/admin/website/other",
                label: "Other Pages",
                icon: FileText,
                permission: "settings.read",
              },
            ],
          },
        ],
      },

      */
    ],
  },
];

export const roleMeta: Record<
  DashboardRole,
  { title: string; subtitle: string }
> = {
  student: { title: "Student Portal", subtitle: "Learn · Grow · Excel" },
  teacher: { title: "Teacher Portal", subtitle: "Teach · Mentor · Inspire" },
  admin: { title: "Admin Portal", subtitle: "Manage the whole school" },
  member: { title: "Member Portal", subtitle: "Attendance · News & Events" },
};

/* ── API response shapes (mirror the backend; no mock data lives here) ── */

export interface StatTileData {
  id: string;
  label: string;
  value: string;
  hint?: string;
}

export interface InvoiceData {
  id: string;
  invoiceNo: string;
  term: string;
  amountKobo: number;
  paidKobo: number;
  status: "UNPAID" | "PART_PAID" | "PAID" | "OVERDUE";
  dueDate?: string;
  payments?: Array<{
    id: string;
    amountKobo: number;
    method: string;
    reference: string;
    status: string;
    createdAt: string;
  }>;
}

export interface GradeData {
  id: string;
  subject: string;
  className: string;
  session: string;
  term: string;
  ca: number;
  exam: number;
  total: number;
  grade: string;
  remark?: string | null;
  published: boolean;
}

/** Grade (class) options for result filters and entry forms. */
export const CLASS_OPTIONS = [
  "Creche",
  "KG 1",
  "KG 2",
  "Primary 1",
  "Primary 2",
  "Primary 3",
  "Primary 4",
  "Primary 5",
  "Primary 6",
  "JSS 1 Gold",
  "JSS 2 Diamond",
  "JSS 3 Emerald",
  "SS 1",
  "SS 2",
  "SS 3",
];

/** Term options — First / Second / Third. */
export const TERM_OPTIONS = ["First Term", "Second Term", "Third Term"];

/** Session (academic year) options centred on the current year, e.g. 2025/2026. */
export const sessionOptions = () => {
  const cy = new Date().getFullYear();
  const years: string[] = [];
  for (let y = cy - 3; y <= cy + 4; y++) years.push(`${y}/${y + 1}`);
  return years.reverse();
};

export interface HomeworkData {
  id: string;
  title: string;
  subject: string;
  className: string;
  dueAt: string;
  instructions?: string | null;
  attachmentUrl?: string | null;
  maxScore: number;
  teacher?: { user_name: string };
  submission?: {
    id: string;
    status: string;
    score?: number | null;
    feedback?: string | null;
    fileUrl?: string | null;
  } | null;
}

export interface LessonData {
  id: string;
  topic: string;
  subject: string;
  className: string;
  startsAt: string;
  durationMins: number;
  joinUrl: string;
  notesUrl?: string | null;
  recordingUrl?: string | null;
  coverUrl?: string | null;
  status: string;
  teacher?: { user_name: string };
}

export interface NoticeData {
  id: string;
  slug?: string | null;
  title: string;
  description?: string | null;
  body: string;
  category: string;
  audience: string;
  coverUrl?: string | null;
  isPublished: boolean;
  likeCount: number;
  dislikeCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface MaterialItem {
  id: string;
  name: string;
  description?: string | null;
  fileUrl: string;
  fileName?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  isPublished: boolean;
  classId?: string | null;
  class?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt?: string;
  uploader?: { user_name: string };
}

export interface StudentRow {
  id: string;
  user_name: string;
  user_email: string;
  active: boolean;
  img?: string | null;
  classId?: string | null;
  /** Admin-only current password (visible on the Students directory). */
  password_text?: string | null;
  class?: { id: string; name: string } | null;
  student?: {
    studentCode: string;
    className: string;
    photoUrl?: string | null;
    guardianName?: string;
    guardianPhone?: string;
    combinationId?: string | null;
    combination?: { id: string; name: string } | null;
  } | null;
  balanceKobo?: number;
  average?: number | null;
}

export type StatusScope = 'TEACHER' | 'MEMBER' | 'STUDENT';

export interface StatusDefinitionItem {
  id: string;
  name: string;
  scope: StatusScope;
  _count?: { assignments?: number };
  createdAt: string;
  updatedAt: string;
}

export interface StatusAssignmentItem {
  id: string;
  statusId: string;
  userId: string;
  classId?: string | null;
  bio?: string | null;
  createdAt: string;
  status: { id: string; name: string; scope: StatusScope };
  user: {
    id: string;
    user_name: string;
    user_email: string;
    role: string;
    class?: { id: string; name: string } | null;
  };
  class?: { id: string; name: string } | null;
}

export interface StaffRow {
  id: string;
  user_name: string;
  user_email: string;
  role: string;
  active: boolean;
  img?: string | null;
  /** Admin-only current password (visible on the Teachers directory). */
  password_text?: string | null;
  teacher?: {
    staffCode: string;
    department?: string;
    photoUrl?: string | null;
    subjects: string[];
  } | null;
}

export interface ClassItem {
  id: string;
  name: string;
}

export interface DisciplineActionItem {  id: string;
  studentId: string;
  action: string;
  reason?: string | null;
  status: 'ACTIVE' | 'LIFTED' | string;
  createdBy: string;
  createdAt: string;
  student?: { id: string; user_name: string; user_email: string } | null;
  creator?: { id: string; user_name: string } | null;
}

export interface FormFieldItem {
  id: string;
  type: 'TEXT' | 'FILL_BLANK' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILE' | 'PAYMENT' | string;
  label: string;
  required: boolean;
  options?: string[] | null;
  config?: { accept?: string[] } | null;
  order: number;
}

export interface FormItem {
  id: string;
  title: string;
  description?: string | null;
  coverUrl?: string | null;
  isPublished: boolean;
  isClosed: boolean;
  amountKobo: number;
  fields?: FormFieldItem[];
  _count?: { fields?: number; responses?: number };
  createdAt: string;
}

export interface FormResponseItem {
  id: string;
  email: string;
  phone?: string | null;
  answers: Record<string, any>;
  paymentRef?: string | null;
  paymentStatus: string;
  createdAt: string;
}

export interface CombinationItem {  id: string;
  name: string;
  subjects: Array<{
    subject: { id: string; name: string; code?: string | null };
  }>;
  _count?: { students: number };
}

export type ExamType = 'CBT1' | 'CBT2' | 'EXAM' | 'TEST' | 'OTHER';

/** One class sitting a shared paper. */
export interface ExamOfferingItem {
  id?: string;
  classId: string;
  combinationId?: string | null;
  visible?: boolean;
  opensAt?: string | null;
  closesAt?: string | null;
  class?: { id?: string; name: string } | null;
  combination?: { id?: string; name: string } | null;
  _count?: { subjects?: number; questions?: number };
}

/** A class that offers a canonical subject (subject.classes). */
export interface SubjectClassLink {
  id: string;
  name: string;
  code?: string | null;
  displayName?: string | null;
  active?: boolean;
  classId?: string;
}

/** Explicit class-subject offering row (subject.classSubjects). */
export interface SubjectClassSubjectLink {
  classId?: string;
  code?: string | null;
  displayName?: string | null;
  active?: boolean;
  class?: { id: string; name: string } | null;
}

export interface ExamItem {
  id: string;
  exam_name: string;
  minutes: number;
  visible?: boolean;
  classId: string;
  /** Known CBT1/CBT2/EXAM/TEST values plus legacy API strings. */
  exam_type?: ExamType | string | null;
  session?: string | null;
  term?: string | null;
  /** Classes sitting this shared paper. Legacy exams may only have classId. */
  offerings?: ExamOfferingItem[];
  classIds?: string[];
  active?: boolean;
  combinationId?: string | null;
  combination?: { id: string; name: string } | null;
  class?: { id?: string; name: string } | null;
  _count?: { questions?: number; results?: number; subjects?: number; offerings?: number };
  students?: number;
}

export interface SubjectItem {
  id: string;
  name: string;
  nameKey?: string | null;
  code?: string | null;
  description?: string | null;
  active?: boolean;
  /** Classes that offer this canonical subject. */
  classes?: SubjectClassLink[];
  /** Explicit offering rows when the API returns them. */
  classSubjects?: SubjectClassSubjectLink[];
  /** Exams sharing this subject (scoped to a class when classId is supplied). */
  exams?: Array<{
    id: string;
    exam_name: string;
    combination?: { name: string } | null;
  }>;
  _count?: { questions?: number; exams?: number; classes?: number; classSubjects?: number };
}

export interface CourseAssignmentItem {
  id: string;
  teacherId: string;
  examId?: string | null;
  subjectId?: string | null;
  classId?: string | null;
  teacher?: { user_name: string };
  exam?: { exam_name: string } | null;
  subject?: { name: string } | null;
  class?: { name: string } | null;
}

export interface OnlineDeploymentSettings {
  questionsPerSubject: number | null;
  perSubjectCounts: Record<string, number>;
  randomizeQuestions: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  timeLimitMinutes: number | null;
  passMark: number | null;
  showScoreImmediately: boolean;
  showCorrectAnswers: boolean;
  allowRetake: boolean;
  maxAttempts: number;
  allowCalculator: boolean;
  instructions: string | null;
  opensAt: string | null;
  closesAt: string | null;
  graceMinutes: number;
  negativeMarking: number;
}

export interface ExamDeploymentScope {
  classIds?: string[];
  examIds?: string[];
  subjectIds?: string[];
}

export interface ExamDeploymentItem {
  id: string;
  code: string;
  mode: "ONLINE" | "OFFLINE";
  status: "DRAFT" | "LIVE" | "ENDED";
  createdAt: string;
  exam?: { id: string; exam_name: string; minutes: number; classId?: string; class?: { id: string; name: string } | null } | null;
  scope?: ExamDeploymentScope | null;
  settings?: OnlineDeploymentSettings | null;
  deploymentSecurity?: { id: string; name: string; mode: "ONLINE" | "OFFLINE"; isDefault?: boolean } | null;
}
