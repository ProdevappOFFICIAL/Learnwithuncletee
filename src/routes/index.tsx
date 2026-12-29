import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTES } from './paths';
import { RequireAuth, RequireOwner, RequireRole } from './guards';
import { HomePage } from '@/pages/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { AcademicsPage } from '@/pages/AcademicsPage';
import { AdmissionsPage } from '@/pages/AdmissionsPage';
import { StudentLifePage } from '@/pages/StudentLifePage';
import { ServicesPage } from '@/pages/ServicesPage';
import { NewsPage } from '@/pages/NewsPage';
import { NewsDetailPage } from '@/pages/NewsDetailPage';
import { GalleryPage } from '@/pages/GalleryPage';
import { ContactPage } from '@/pages/ContactPage';
import { UncleTeepediaPage } from '@/pages/UncleTeepediaPage';
import { UncleTeepediaWatchPage } from '@/pages/UncleTeepediaWatchPage';
import { LoginPage } from '@/pages/LoginPage';
import { OwnerLoginPage } from '@/pages/OwnerLoginPage';
import { OwnerLayout } from '@/pages/owner/OwnerLayout';
import { OwnerOverviewPage } from '@/pages/owner/OwnerOverviewPage';
import { OwnerSiteControlPage } from '@/pages/owner/OwnerSiteControlPage';
import { OwnerAccountsPage } from '@/pages/owner/OwnerAccountsPage';
import { OwnerAccessPage } from '@/pages/owner/OwnerAccessPage';
import { OwnerLayoutPage } from '@/pages/owner/OwnerLayoutPage';
import { OwnerLocksPage } from '@/pages/owner/OwnerLocksPage';
import { OwnerNotificationsPage } from '@/pages/owner/OwnerNotificationsPage';
import { OwnerSecurityPage } from '@/pages/owner/OwnerSecurityPage';
import { OwnerAuditPage } from '@/pages/owner/OwnerAuditPage';
import { ConnectDesktopPage } from '@/pages/ConnectDesktopPage';
import { ExaminationPage } from '@/pages/ExaminationPage';
import { ExamRoomPage } from '@/pages/ExamRoomPage';
import { ExamDashboardPage } from '@/pages/ExamDashboardPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { SchoolCalendarReadOnlyPage } from '@/components/dashboard/SchoolCalendarReadOnlyPage';
import { adminNav, studentNav, teacherNav } from '@/data/dashboard';
import { DashboardIndexPage } from '@/pages/dashboard/DashboardIndexPage';
import { StudentDashboardPage } from '@/pages/dashboard/student/StudentDashboardPage';
import { StudentFeesPage } from '@/pages/dashboard/student/StudentFeesPage';
import { StudentResultsPage } from '@/pages/dashboard/student/StudentResultsPage';
import { StudentResultNotificationPage } from '@/pages/dashboard/student/StudentResultNotificationPage';
import { StudentResultDetailPage } from '@/pages/dashboard/student/StudentResultDetailPage';
import { StudentExamReportPage } from '@/pages/dashboard/student/StudentExamReportPage';
import { StudentAssignmentsPage } from '@/pages/dashboard/student/StudentAssignmentsPage';
import { StudentVirtualClassPage } from '@/pages/dashboard/student/StudentVirtualClassPage';
import { StudentMaterialsPage } from '@/pages/dashboard/student/StudentMaterialsPage';
import { StudentConductPage } from '@/pages/dashboard/student/StudentConductPage';
import { StudentTransactionsPage } from '@/pages/dashboard/student/StudentTransactionsPage';
import { TeacherDashboardPage } from '@/pages/dashboard/teacher/TeacherDashboardPage';
import { TeacherAttendancePage } from '@/pages/dashboard/teacher/TeacherAttendancePage';
import { TeacherAssignmentsPage } from '@/pages/dashboard/teacher/TeacherAssignmentsPage';
import { TeacherResultsPage } from '@/pages/dashboard/teacher/TeacherResultsPage';
import { TeacherClassesPage } from '@/pages/dashboard/teacher/TeacherClassesPage';
import { TeacherCourseQuestionsPage } from '@/pages/dashboard/teacher/TeacherCourseQuestionsPage';
import { TeacherResultsNotificationPage } from '@/pages/dashboard/teacher/TeacherResultsNotificationPage';
import { DashboardHomePage } from '@/pages/dashboard/DashboardHomePage';
import { AdminStudentsPage } from '@/pages/dashboard/admin/AdminStudentsPage';
import { AdminTeachersPage } from '@/pages/dashboard/admin/AdminTeachersPage';
import { AdminStatusPage } from '@/pages/dashboard/admin/AdminStatusPage';
import { AdminAdmissionsPage } from '@/pages/dashboard/admin/AdminAdmissionsPage';
import { AdminAttendancePage } from '@/pages/dashboard/admin/AdminAttendancePage';
import { AdminFeesPage } from '@/pages/dashboard/admin/AdminFeesPage';
import { AdminResultsPage } from '@/pages/dashboard/admin/AdminResultsPage';
import { AdminResultsNotificationPage } from '@/pages/dashboard/admin/AdminResultsNotificationPage';
import { AdminPPTMarkerPage } from '@/pages/dashboard/admin/AdminPPTMarkerPage';
import { AdminAssignmentsPage } from '@/pages/dashboard/admin/AdminAssignmentsPage';
import { AdminVirtualClassPage } from '@/pages/dashboard/admin/AdminVirtualClassPage';
import { AdminNewsPage } from '@/pages/dashboard/admin/AdminNewsPage';
import { AdminNewsPreviewPage } from '@/pages/dashboard/admin/AdminNewsPreviewPage';
import { AdminMaterialsPage } from '@/pages/dashboard/admin/AdminMaterialsPage';
import { AdminFormsPage } from '@/pages/dashboard/admin/AdminFormsPage';
import { AdminFormPreviewPage } from '@/pages/dashboard/admin/AdminFormPreviewPage';
import { FormResponsesPage } from '@/pages/dashboard/admin/FormResponsesPage';
import { FormPage } from '@/pages/FormPage';
import { FormSuccessPage } from '@/pages/FormSuccessPage';
import { AdminMembersPage } from '@/pages/dashboard/admin/AdminMembersPage';
import { AdminMemberPage } from '@/pages/dashboard/admin/AdminMemberPage';
import { AdminWebsitePage } from '@/pages/dashboard/admin/AdminWebsitePage';
import { AdminWebsitePagesPage } from '@/pages/dashboard/admin/AdminWebsitePagesPage';
import { ExamClassesPage } from '@/pages/dashboard/admin/ExamClassesPage';
import { AdminPrincipalCommentsPage, TeacherClassTeacherCommentsPage } from '@/pages/dashboard/admin/AdminPrincipalCommentsPage';
import { AllExamsPage } from '@/pages/dashboard/admin/AllExamsPage';
import { AllSubjectsPage } from '@/pages/dashboard/admin/AllSubjectsPage';
import { AllQuestionsPage } from '@/pages/dashboard/admin/AllQuestionsPage';
import { QuestionBankPage } from '@/pages/dashboard/admin/QuestionBankPage';
import { AdminCombinationPage } from '@/pages/dashboard/admin/AdminCombinationPage';
import { DeploymentsPage } from '@/pages/dashboard/admin/DeploymentsPage';
import { AdminDeploymentSecurity } from '@/pages/dashboard/admin/AdminDeploymentSecurity';
import { ClassExamsPage } from '@/pages/dashboard/admin/ClassExamsPage';
import { ExamSubjectsPage } from '@/pages/dashboard/admin/ExamSubjectsPage';
import { SubjectQuestionsPage } from '@/pages/dashboard/admin/SubjectQuestionsPage';
import { ExamTestResultsPage } from '@/pages/dashboard/admin/ExamTestResultsPage';
import { WebsiteSectionPage } from '@/pages/dashboard/admin/AdminSectionPage';
import { AdminSettingsPage } from '@/pages/dashboard/admin/AdminSettingsPage';
import { AdminCustomizationPage } from '@/pages/dashboard/admin/AdminCustomizationPage';
import { SitePreviewPage } from '@/pages/site/SitePreviewPage';
import { AdminAuditLogPage } from '@/pages/dashboard/admin/AdminAuditLogPage';
import { RouteError } from '@/components/ui/RouteError';
import AdminResultGeneratorPage from '@/pages/dashboard/admin/AdminResultGeneratorPage';
import { AdminSessionOnline } from '@/pages/dashboard/admin/AdminSessionOnline';
import { AdminSessionOffline } from '@/pages/dashboard/admin/AdminSessionOffline';
import { AdminSessionDetailPage } from '@/pages/dashboard/admin/AdminSessionDetailPage';
import { AdminUncleTeepediaPage } from '@/pages/dashboard/admin/AdminUncleTeepediaPage';
import { AdminUncleTeepediaDetailPage } from '@/pages/dashboard/admin/AdminUncleTeepediaDetailPage';
import { AdminCalendarPage } from '@/pages/dashboard/admin/AdminCalendarPage';
import { AdminFinancePage } from '@/pages/dashboard/admin/AdminFinancePage';
import { FinancePaymentsPage } from '@/pages/dashboard/admin/FinancePaymentsPage';
import { FinanceExpendituresPage } from '@/pages/dashboard/admin/FinanceExpendituresPage';
import { FinanceReportsPage } from '@/pages/dashboard/admin/FinanceReportsPage';
import { FinanceSettingsPage } from '@/pages/dashboard/admin/FinanceSettingsPage';
import { FeeNoticesPage } from '@/pages/dashboard/admin/FeeNoticesPage';
import { AdminEnquiriesPage } from '@/pages/dashboard/admin/AdminEnquiriesPage';
import { AdminResetPasswordPage } from '@/pages/dashboard/admin/AdminResetPasswordPage';
import { StudentMaterialViewPage } from '@/pages/dashboard/student/StudentMaterialViewPage';
import { AssistancePage } from '@/pages/AssistancePage';
import { StudentUncleTeepediaPage } from '@/pages/dashboard/student/StudentUncleTeepediaPage';
import { StudentUncleTeepediaPlayPage } from '@/pages/dashboard/student/StudentUncleTeepediaPlayPage';

const appRoutes = [
  { path: ROUTES.home, element: <HomePage /> },
  { path: ROUTES.about, element: <AboutPage /> },
  { path: ROUTES.academics, element: <AcademicsPage /> },
  { path: ROUTES.admissions, element: <AdmissionsPage /> },
  { path: ROUTES.studentLife, element: <StudentLifePage /> },
  { path: ROUTES.services, element: <ServicesPage /> },
  { path: ROUTES.news, element: <NewsPage /> },
  { path: ROUTES.newsDetail, element: <NewsDetailPage /> },
  { path: ROUTES.gallery, element: <GalleryPage /> },
  { path: ROUTES.contact, element: <ContactPage /> },
  { path: ROUTES.assistance, element: <AssistancePage /> },
  { path: ROUTES.uncleTeepedia, element: <UncleTeepediaPage /> },
  { path: ROUTES.uncleTeepediaWatch, element: <UncleTeepediaWatchPage /> },
  { path: ROUTES.login, element: <LoginPage /> },
  { path: ROUTES.ownerLogin, element: <OwnerLoginPage /> },
  {
    path: ROUTES.ownerDashboard,
    element: (
      <RequireOwner>
        <OwnerLayout />
      </RequireOwner>
    ),
    children: [
      { index: true, element: <OwnerOverviewPage /> },
      { path: 'site-control', element: <OwnerSiteControlPage /> },
      { path: 'accounts', element: <OwnerAccountsPage /> },
      { path: 'access', element: <OwnerAccessPage /> },
      { path: 'layout', element: <OwnerLayoutPage /> },
      { path: 'locks', element: <OwnerLocksPage /> },
      { path: 'notifications', element: <OwnerNotificationsPage /> },
      { path: 'security', element: <OwnerSecurityPage /> },
      { path: 'audit', element: <OwnerAuditPage /> },
      { path: '*', element: <OwnerOverviewPage /> },
    ],
  },
  {
    path: '/site-preview/:pageKey',
    element: <RequireAuth />,
    children: [
      {
        index: true,
        element: (
          <RequireRole allow={['ADMIN', 'MEMBER']}>
            <SitePreviewPage />
          </RequireRole>
        ),
      },
    ],
  },
  {
    path: ROUTES.connectDesktop,
    element: <RequireAuth />,
    children: [{ index: true, element: <ConnectDesktopPage /> }],
  },
  { path: ROUTES.examDashboard, element: <ExamDashboardPage /> },
  { path: ROUTES.examination, element: <ExaminationPage /> },
  { path: ROUTES.examinationRoom, element: <ExamRoomPage /> },
  { path: ROUTES.formPublic, element: <FormPage /> },
  { path: ROUTES.formSuccess, element: <FormSuccessPage /> },
  { path: ROUTES.dashboard, element: <DashboardIndexPage /> },
  {
    path: ROUTES.studentDashboard,
    element: <RequireAuth />,
    children: [
      {
        element: (
          <RequireRole allow={['STUDENT', 'PARENT']}>
            <DashboardLayout role="student" nav={studentNav} />
          </RequireRole>
        ),
        children: [
          { index: true, element: <StudentDashboardPage /> },
          { path: 'calendar', element: <SchoolCalendarReadOnlyPage /> },
          { path: 'fees', element: <StudentFeesPage /> },
          { path: 'results', element: <StudentResultsPage /> },
          { path: 'result-notification', element: <StudentResultNotificationPage /> },
          { path: 'results/:origin/:id', element: <StudentResultDetailPage /> },
          { path: 'results/:origin/:id/report', element: <StudentExamReportPage /> },
          { path: 'assignments', element: <StudentAssignmentsPage /> },
          { path: 'virtual-class', element: <StudentVirtualClassPage /> },
          { path: 'materials', element: <StudentMaterialsPage /> },
          { path: 'materials/:id', element: <StudentMaterialViewPage /> },
          { path: 'conduct', element: <StudentConductPage /> },
          { path: 'transactions', element: <StudentTransactionsPage /> },
          { path: 'uncleteepedia', element: <StudentUncleTeepediaPage /> },
          { path: 'uncleteepedia/:sessionId', element: <StudentUncleTeepediaPlayPage /> },
        ],
      },
    ],
  },
  {
    path: ROUTES.teacherDashboard,
    element: <RequireAuth />,
    children: [
      {
        element: (
          <RequireRole allow={['TEACHER']}>
            <DashboardLayout role="teacher" nav={teacherNav} />
          </RequireRole>
        ),
        children: [
          { index: true, element: <TeacherDashboardPage /> },
          { path: 'calendar', element: <SchoolCalendarReadOnlyPage /> },
          { path: 'attendance', element: <TeacherAttendancePage /> },
          { path: 'attendance', element: <TeacherAttendancePage /> },
          { path: 'assignments', element: <TeacherAssignmentsPage /> },
          { path: 'results', element: <TeacherResultsPage /> },
          { path: 'results-notification', element: <TeacherResultsNotificationPage /> },
          { path: 'classes', element: <TeacherClassesPage /> },
          { path: 'courses/questions', element: <TeacherCourseQuestionsPage /> },
          { path: 'principal-comments', element: <AdminPrincipalCommentsPage /> },
          { path: 'class-teacher-comments', element: <TeacherClassTeacherCommentsPage /> },
        ],
      },
    ],
  },
  {
    path: ROUTES.adminDashboard,
    element: <RequireAuth />,
    children: [
      {
        element: (
          <RequireRole allow={['ADMIN', 'MEMBER']}>
            <DashboardLayout role="admin" nav={adminNav} />
          </RequireRole>
        ),
        children: [
          { index: true, element: <DashboardHomePage /> },
          { path: 'members', element: <AdminMembersPage /> },
          { path: 'members/list', element: <AdminMemberPage /> },
          { path: 'members/reset-password', element: <AdminResetPasswordPage /> },
          { path: 'students', element: <AdminStudentsPage /> },
          { path: 'teachers', element: <AdminTeachersPage /> },
          { path: 'teachers/statuses', element: <AdminStatusPage /> },
          { path: 'admissions', element: <AdminAdmissionsPage /> },
          { path: 'attendance', element: <AdminAttendancePage /> },
          { path: 'attendance', element: <AdminAttendancePage /> },
          { path: 'fees', element: <AdminFeesPage /> },
          {
            path: 'finance',
            element: <AdminFinancePage />,
            children: [
              { index: true, element: <FinancePaymentsPage /> },
              { path: 'expenditures', element: <FinanceExpendituresPage /> },
              { path: 'reports', element: <FinanceReportsPage /> },
              { path: 'settings', element: <FinanceSettingsPage /> },
              { path: 'notices', element: <FeeNoticesPage /> },
            ],
          },
          { path: 'calendar', element: <AdminCalendarPage /> },
          { path: 'calendar-read', element: <SchoolCalendarReadOnlyPage /> },
          { path: 'results', element: <AdminResultsPage /> },
          { path: 'results-notification', element: <AdminResultsNotificationPage /> },
          { path: 'ppt-marker', element: <AdminPPTMarkerPage /> },
          { path: 'assignments', element: <AdminAssignmentsPage /> },
          { path: 'virtual-class', element: <AdminVirtualClassPage /> },
          { path: 'news', element: <AdminNewsPage /> },
          { path: 'news/preview', element: <AdminNewsPreviewPage /> },
          { path: 'materials', element: <AdminMaterialsPage /> },
          { path: 'forms', element: <AdminFormsPage /> },
          { path: 'forms/preview', element: <AdminFormPreviewPage /> },
          { path: 'forms/responses', element: <FormResponsesPage /> },
          { path: 'enquiries', element: <AdminEnquiriesPage /> },
          { path: 'exams', element: <ExamClassesPage /> },
          { path: 'exams/all', element: <AllExamsPage /> },
          { path: 'exams/subjects', element: <AllSubjectsPage /> },
          { path: 'exams/questions', element: <AllQuestionsPage /> },
          { path: 'exams/question-bank', element: <QuestionBankPage /> },
          { path: 'exams/combinations', element: <AdminCombinationPage /> },
          { path: 'exams/deployments', element: <DeploymentsPage /> },
          { path: 'exams/deployment-security', element: <AdminDeploymentSecurity /> },
          { path: 'exams/results', element: <ExamTestResultsPage origin="ONLINE" /> },
          { path: 'exams/results/offline', element: <ExamTestResultsPage origin="OFFLINE" /> },
          { path: 'exams/sessions', element: <AdminSessionOnline /> },
          { path: 'exams/sessions/offline', element: <AdminSessionOffline /> },
          { path: 'exams/sessions/:mode/:id', element: <AdminSessionDetailPage /> },
          { path: 'exams/:classId', element: <ClassExamsPage /> },
          { path: 'exams/:classId/:examId', element: <ExamSubjectsPage /> },
          { path: 'exams/:classId/:examId/:subjectId', element: <SubjectQuestionsPage /> },
          { path: 'website', element: <AdminWebsitePage /> },
          { path: 'website/pages', element: <AdminWebsitePagesPage /> },
          { path: 'website/:section', element: <WebsiteSectionPage /> },
          { path: 'settings', element: <AdminSettingsPage /> },
          { path: 'customization', element: <AdminCustomizationPage /> },
          { path: 'audit-log', element: <AdminAuditLogPage /> },
          { path: 'result-generator', element: <AdminResultGeneratorPage /> },
          { path: 'principal-comments', element: <AdminPrincipalCommentsPage /> },
          { path: 'uncleteepedia', element: <AdminUncleTeepediaPage /> },
          { path: 'uncleteepedia/:id', element: <AdminUncleTeepediaDetailPage /> },
        ],
      },
    ],
  },
  // Back-compat alias: /admin/student -> /dashboard/student
  { path: '/admin/student/*', element: <Navigate to={ROUTES.studentDashboard} replace /> },
  { path: ROUTES.notFound, element: <NotFoundPage /> },
];

// Every top-level route gets the branded error element; nested dashboard
// pages inherit it by bubbling, so a crash in any page (e.g. a typo'd
// variable) shows this dialog instead of the router's default error screen.
export const router = createBrowserRouter(
  appRoutes.map((r) => ({ errorElement: <RouteError />, ...r })),
);
