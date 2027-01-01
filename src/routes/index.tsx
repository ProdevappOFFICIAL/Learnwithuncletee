import { lazy, type ComponentType } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTES } from './paths';
import { RequireAuth, RequireOwner, RequireRole } from './guards';

/**
 * Route-level code splitting: every page is fetched on demand and shown with
 * a neutral shimmer skeleton while its chunk loads. Named exports are adapted
 * to React.lazy's default-export contract.
 */
const lazyNamed = (
  loader: () => Promise<Record<string, any>>,
  name: string,
): ComponentType<any> =>
  lazy(async () => ({ default: (await loader())[name] })) as unknown as ComponentType<any>;

import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { adminNav, studentNav, teacherNav } from '@/data/dashboard';
import { RouteError } from '@/components/ui/RouteError';
import { ElearnStaffProvider } from '@/elearning/auth/ElearnAuthContext';
import { ElearnConsoleLayout } from '@/pages/dashboard/elearn/ElearnConsoleLayout';

// Elearn console (separate API + separate accounts)
const ElearnStaffLoginPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnStaffLoginPage'), 'ElearnStaffLoginPage');
const ElearnOverviewPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnOverviewPage'), 'ElearnOverviewPage');
const ElearnSubjectsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnContentPages'), 'ElearnSubjectsPage');
const ElearnTopicsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnTopicsPage'), 'ElearnTopicsPage');
const ElearnLessonsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnContentPages'), 'ElearnLessonsPage');
const ElearnVideosPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnContentPages'), 'ElearnVideosPage');
const ElearnNewsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnContentPages'), 'ElearnNewsPage');
const ElearnQuestionBankPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnAssessmentPages'), 'ElearnQuestionBankPage');
const ElearnExamYearsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnAssessmentPages'), 'ElearnExamYearsPage');
const ElearnExamSubjectsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnAssessmentPages'), 'ElearnExamSubjectsPage');
const ElearnSubjectLandingPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnSubjectLandingPage'), 'ElearnSubjectLandingPage');
const ElearnQuestionsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnQuestionsPage'), 'ElearnQuestionsPage');
const ElearnSharedQuestionsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnSharedQuestionsPage'), 'ElearnSharedQuestionsPage');
const ElearnQuestionScanPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnQuestionScanPage'), 'ElearnQuestionScanPage');
const ElearnPracticeSetsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnAssessmentPages'), 'ElearnPracticeSetsPage');
const ElearnAttemptsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnAssessmentPages'), 'ElearnAttemptsPage');
const ElearnQaPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnCommunityPages'), 'ElearnQaPage');
const ElearnLeaderboardPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnCommunityPages'), 'ElearnLeaderboardPage');
const ElearnAccountsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnAccountPages'), 'ElearnAccountsPage');
const ElearnSettingsPage = lazyNamed(() => import('@/pages/dashboard/elearn/ElearnSettingsPage'), 'ElearnSettingsPage');

const HomePage = lazyNamed(() => import('@/pages/HomePage'), 'HomePage');
const AboutPage = lazyNamed(() => import('@/pages/AboutPage'), 'AboutPage');
const AcademicsPage = lazyNamed(() => import('@/pages/AcademicsPage'), 'AcademicsPage');
const AdmissionsPage = lazyNamed(() => import('@/pages/AdmissionsPage'), 'AdmissionsPage');
const StudentLifePage = lazyNamed(() => import('@/pages/StudentLifePage'), 'StudentLifePage');
const ServicesPage = lazyNamed(() => import('@/pages/ServicesPage'), 'ServicesPage');
const NewsPage = lazyNamed(() => import('@/pages/NewsPage'), 'NewsPage');
const NewsDetailPage = lazyNamed(() => import('@/pages/NewsDetailPage'), 'NewsDetailPage');
const GalleryPage = lazyNamed(() => import('@/pages/GalleryPage'), 'GalleryPage');
const ContactPage = lazyNamed(() => import('@/pages/ContactPage'), 'ContactPage');
const UncleTeepediaPage = lazyNamed(() => import('@/pages/UncleTeepediaPage'), 'UncleTeepediaPage');
const UncleTeepediaWatchPage = lazyNamed(() => import('@/pages/UncleTeepediaWatchPage'), 'UncleTeepediaWatchPage');
const LoginPage = lazyNamed(() => import('@/pages/LoginPage'), 'LoginPage');
const AdminLoginPage = lazyNamed(() => import('@/pages/AdminLoginPage'), 'AdminLoginPage');
const OwnerLoginPage = lazyNamed(() => import('@/pages/OwnerLoginPage'), 'OwnerLoginPage');
const OwnerLayout = lazyNamed(() => import('@/pages/owner/OwnerLayout'), 'OwnerLayout');
const OwnerOverviewPage = lazyNamed(() => import('@/pages/owner/OwnerOverviewPage'), 'OwnerOverviewPage');
const OwnerSiteControlPage = lazyNamed(() => import('@/pages/owner/OwnerSiteControlPage'), 'OwnerSiteControlPage');
const OwnerAccountsPage = lazyNamed(() => import('@/pages/owner/OwnerAccountsPage'), 'OwnerAccountsPage');
const OwnerAccessPage = lazyNamed(() => import('@/pages/owner/OwnerAccessPage'), 'OwnerAccessPage');
const OwnerLayoutPage = lazyNamed(() => import('@/pages/owner/OwnerLayoutPage'), 'OwnerLayoutPage');
const OwnerLocksPage = lazyNamed(() => import('@/pages/owner/OwnerLocksPage'), 'OwnerLocksPage');
const OwnerNotificationsPage = lazyNamed(() => import('@/pages/owner/OwnerNotificationsPage'), 'OwnerNotificationsPage');
const OwnerSecurityPage = lazyNamed(() => import('@/pages/owner/OwnerSecurityPage'), 'OwnerSecurityPage');
const OwnerAuditPage = lazyNamed(() => import('@/pages/owner/OwnerAuditPage'), 'OwnerAuditPage');
const ConnectDesktopPage = lazyNamed(() => import('@/pages/ConnectDesktopPage'), 'ConnectDesktopPage');
const ExaminationPage = lazyNamed(() => import('@/pages/ExaminationPage'), 'ExaminationPage');
const ExamRoomPage = lazyNamed(() => import('@/pages/ExamRoomPage'), 'ExamRoomPage');
const ExamDashboardPage = lazyNamed(() => import('@/pages/ExamDashboardPage'), 'ExamDashboardPage');
const NotFoundPage = lazyNamed(() => import('@/pages/NotFoundPage'), 'NotFoundPage');
const SchoolCalendarReadOnlyPage = lazyNamed(() => import('@/components/dashboard/SchoolCalendarReadOnlyPage'), 'SchoolCalendarReadOnlyPage');
const DashboardIndexPage = lazyNamed(() => import('@/pages/dashboard/DashboardIndexPage'), 'DashboardIndexPage');
const StudentDashboardPage = lazyNamed(() => import('@/pages/dashboard/student/StudentDashboardPage'), 'StudentDashboardPage');
const StudentFeesPage = lazyNamed(() => import('@/pages/dashboard/student/StudentFeesPage'), 'StudentFeesPage');
const StudentResultsPage = lazyNamed(() => import('@/pages/dashboard/student/StudentResultsPage'), 'StudentResultsPage');
const StudentResultNotificationPage = lazyNamed(() => import('@/pages/dashboard/student/StudentResultNotificationPage'), 'StudentResultNotificationPage');
const StudentResultDetailPage = lazyNamed(() => import('@/pages/dashboard/student/StudentResultDetailPage'), 'StudentResultDetailPage');
const StudentExamReportPage = lazyNamed(() => import('@/pages/dashboard/student/StudentExamReportPage'), 'StudentExamReportPage');
const StudentAssignmentsPage = lazyNamed(() => import('@/pages/dashboard/student/StudentAssignmentsPage'), 'StudentAssignmentsPage');
const StudentVirtualClassPage = lazyNamed(() => import('@/pages/dashboard/student/StudentVirtualClassPage'), 'StudentVirtualClassPage');
const StudentMaterialsPage = lazyNamed(() => import('@/pages/dashboard/student/StudentMaterialsPage'), 'StudentMaterialsPage');
const StudentConductPage = lazyNamed(() => import('@/pages/dashboard/student/StudentConductPage'), 'StudentConductPage');
const StudentTransactionsPage = lazyNamed(() => import('@/pages/dashboard/student/StudentTransactionsPage'), 'StudentTransactionsPage');
const TeacherDashboardPage = lazyNamed(() => import('@/pages/dashboard/teacher/TeacherDashboardPage'), 'TeacherDashboardPage');
const TeacherAttendancePage = lazyNamed(() => import('@/pages/dashboard/teacher/TeacherAttendancePage'), 'TeacherAttendancePage');
const TeacherAssignmentsPage = lazyNamed(() => import('@/pages/dashboard/teacher/TeacherAssignmentsPage'), 'TeacherAssignmentsPage');
const TeacherResultsPage = lazyNamed(() => import('@/pages/dashboard/teacher/TeacherResultsPage'), 'TeacherResultsPage');
const TeacherClassesPage = lazyNamed(() => import('@/pages/dashboard/teacher/TeacherClassesPage'), 'TeacherClassesPage');
const TeacherCourseQuestionsPage = lazyNamed(() => import('@/pages/dashboard/teacher/TeacherCourseQuestionsPage'), 'TeacherCourseQuestionsPage');
const TeacherExamPreviewPage = lazyNamed(() => import('@/pages/dashboard/teacher/TeacherExamPreviewPage'), 'TeacherExamPreviewPage');
const TeacherResultsNotificationPage = lazyNamed(() => import('@/pages/dashboard/teacher/TeacherResultsNotificationPage'), 'TeacherResultsNotificationPage');
const DashboardHomePage = lazyNamed(() => import('@/pages/dashboard/DashboardHomePage'), 'DashboardHomePage');
const AdminStudentsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminStudentsPage'), 'AdminStudentsPage');
const AdminTeachersPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminTeachersPage'), 'AdminTeachersPage');
const AdminStatusPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminStatusPage'), 'AdminStatusPage');
const AdminAdmissionsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminAdmissionsPage'), 'AdminAdmissionsPage');
const AdminAttendancePage = lazyNamed(() => import('@/pages/dashboard/admin/AdminAttendancePage'), 'AdminAttendancePage');
const AdminFeesPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminFeesPage'), 'AdminFeesPage');
const AdminResultsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminResultsPage'), 'AdminResultsPage');
const AdminResultsNotificationPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminResultsNotificationPage'), 'AdminResultsNotificationPage');
const AdminPPTMarkerPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminPPTMarkerPage'), 'AdminPPTMarkerPage');
const AdminAssignmentsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminAssignmentsPage'), 'AdminAssignmentsPage');
const AdminVirtualClassPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminVirtualClassPage'), 'AdminVirtualClassPage');
const AdminNewsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminNewsPage'), 'AdminNewsPage');
const AdminNewsPreviewPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminNewsPreviewPage'), 'AdminNewsPreviewPage');
const AdminMaterialsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminMaterialsPage'), 'AdminMaterialsPage');
const AdminFormsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminFormsPage'), 'AdminFormsPage');
const AdminFormPreviewPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminFormPreviewPage'), 'AdminFormPreviewPage');
const FormResponsesPage = lazyNamed(() => import('@/pages/dashboard/admin/FormResponsesPage'), 'FormResponsesPage');
const FormPage = lazyNamed(() => import('@/pages/FormPage'), 'FormPage');
const FormSuccessPage = lazyNamed(() => import('@/pages/FormSuccessPage'), 'FormSuccessPage');
const AdminMembersPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminMembersPage'), 'AdminMembersPage');
const AdminMemberPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminMemberPage'), 'AdminMemberPage');
const AdminWebsitePage = lazyNamed(() => import('@/pages/dashboard/admin/AdminWebsitePage'), 'AdminWebsitePage');
const AdminWebsitePagesPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminWebsitePagesPage'), 'AdminWebsitePagesPage');
const ExamClassesPage = lazyNamed(() => import('@/pages/dashboard/admin/ExamClassesPage'), 'ExamClassesPage');
const AdminPrincipalCommentsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminPrincipalCommentsPage'), 'AdminPrincipalCommentsPage');
const TeacherClassTeacherCommentsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminPrincipalCommentsPage'), 'TeacherClassTeacherCommentsPage');
const AllExamsPage = lazyNamed(() => import('@/pages/dashboard/admin/AllExamsPage'), 'AllExamsPage');
const AllSubjectsPage = lazyNamed(() => import('@/pages/dashboard/admin/AllSubjectsPage'), 'AllSubjectsPage');
const AllQuestionsPage = lazyNamed(() => import('@/pages/dashboard/admin/AllQuestionsPage'), 'AllQuestionsPage');
const QuestionBankPage = lazyNamed(() => import('@/pages/dashboard/admin/QuestionBankPage'), 'QuestionBankPage');
const AdminCombinationPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminCombinationPage'), 'AdminCombinationPage');
const DeploymentsPage = lazyNamed(() => import('@/pages/dashboard/admin/DeploymentsPage'), 'DeploymentsPage');
const AdminDeploymentSecurity = lazyNamed(() => import('@/pages/dashboard/admin/AdminDeploymentSecurity'), 'AdminDeploymentSecurity');
const ClassExamsPage = lazyNamed(() => import('@/pages/dashboard/admin/ClassExamsPage'), 'ClassExamsPage');
const ExamSubjectsPage = lazyNamed(() => import('@/pages/dashboard/admin/ExamSubjectsPage'), 'ExamSubjectsPage');
const SubjectQuestionsPage = lazyNamed(() => import('@/pages/dashboard/admin/SubjectQuestionsPage'), 'SubjectQuestionsPage');
const ExamTestResultsPage = lazyNamed(() => import('@/pages/dashboard/admin/ExamTestResultsPage'), 'ExamTestResultsPage');
const WebsiteSectionPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminSectionPage'), 'WebsiteSectionPage');
const AdminSettingsPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminSettingsPage'), 'AdminSettingsPage');
const AdminCustomizationPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminCustomizationPage'), 'AdminCustomizationPage');
const SitePreviewPage = lazyNamed(() => import('@/pages/site/SitePreviewPage'), 'SitePreviewPage');
const AdminAuditLogPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminAuditLogPage'), 'AdminAuditLogPage');
const AdminResultGeneratorPage = lazy(() => import('@/pages/dashboard/admin/AdminResultGeneratorPage'));
const AdminSessionOnline = lazyNamed(() => import('@/pages/dashboard/admin/AdminSessionOnline'), 'AdminSessionOnline');
const AdminSessionOffline = lazyNamed(() => import('@/pages/dashboard/admin/AdminSessionOffline'), 'AdminSessionOffline');
const AdminSessionDetailPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminSessionDetailPage'), 'AdminSessionDetailPage');
const AdminUncleTeepediaPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminUncleTeepediaPage'), 'AdminUncleTeepediaPage');
const AdminUncleTeepediaDetailPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminUncleTeepediaDetailPage'), 'AdminUncleTeepediaDetailPage');
const AdminCalendarPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminCalendarPage'), 'AdminCalendarPage');
const AdminFinancePage = lazyNamed(() => import('@/pages/dashboard/admin/AdminFinancePage'), 'AdminFinancePage');
const FinancePaymentsPage = lazyNamed(() => import('@/pages/dashboard/admin/FinancePaymentsPage'), 'FinancePaymentsPage');
const FinanceExpendituresPage = lazyNamed(() => import('@/pages/dashboard/admin/FinanceExpendituresPage'), 'FinanceExpendituresPage');
const FinanceReportsPage = lazyNamed(() => import('@/pages/dashboard/admin/FinanceReportsPage'), 'FinanceReportsPage');
const FinanceSettingsPage = lazyNamed(() => import('@/pages/dashboard/admin/FinanceSettingsPage'), 'FinanceSettingsPage');
const FeeNoticesPage = lazyNamed(() => import('@/pages/dashboard/admin/FeeNoticesPage'), 'FeeNoticesPage');
const AdminEnquiriesPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminEnquiriesPage'), 'AdminEnquiriesPage');
const AdminResetPasswordPage = lazyNamed(() => import('@/pages/dashboard/admin/AdminResetPasswordPage'), 'AdminResetPasswordPage');
const StudentMaterialViewPage = lazyNamed(() => import('@/pages/dashboard/student/StudentMaterialViewPage'), 'StudentMaterialViewPage');
const AssistancePage = lazyNamed(() => import('@/pages/AssistancePage'), 'AssistancePage');
const StudentUncleTeepediaPage = lazyNamed(() => import('@/pages/dashboard/student/StudentUncleTeepediaPage'), 'StudentUncleTeepediaPage');
const StudentUncleTeepediaPlayPage = lazyNamed(() => import('@/pages/dashboard/student/StudentUncleTeepediaPlayPage'), 'StudentUncleTeepediaPlayPage');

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
  { path: ROUTES.adminLogin, element: <AdminLoginPage /> },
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
          { path: 'courses/preview', element: <TeacherExamPreviewPage /> },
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
  // ── Elearn console (wired to api-elearn, independent of school auth) ────────
  {
    path: ROUTES.elearnStaffLogin,
    element: (
      <ElearnStaffProvider>
        <ElearnStaffLoginPage />
      </ElearnStaffProvider>
    ),
  },
  {
    path: ROUTES.elearnConsole,
    element: (
      <ElearnStaffProvider>
        <ElearnConsoleLayout />
      </ElearnStaffProvider>
    ),
    children: [
      { index: true, element: <ElearnOverviewPage /> },
      { path: 'subjects', element: <ElearnSubjectsPage /> },
      { path: 'topics', element: <ElearnTopicsPage /> },
      { path: 'lessons', element: <ElearnLessonsPage /> },
      { path: 'videos', element: <ElearnVideosPage /> },
      { path: 'news', element: <ElearnNewsPage /> },
      { path: 'questions', element: <ElearnQuestionBankPage /> },
      { path: 'questions/:examTypeId', element: <ElearnExamYearsPage /> },
      { path: 'questions/:examTypeId/schools/:schoolId', element: <ElearnExamYearsPage /> },
      { path: 'questions/:examTypeId/:yearId', element: <ElearnExamSubjectsPage /> },
      { path: 'questions/:examTypeId/:yearId/:subjectSlug', element: <ElearnSubjectLandingPage /> },
      { path: 'questions/:examTypeId/:yearId/:subjectSlug/questions', element: <ElearnQuestionsPage /> },
      { path: 'questions/:examTypeId/:yearId/:subjectSlug/shared', element: <ElearnSharedQuestionsPage /> },
      { path: 'questions/:examTypeId/:yearId/:subjectSlug/scan', element: <ElearnQuestionScanPage /> },
      { path: 'practice-sets', element: <ElearnPracticeSetsPage /> },
      { path: 'attempts', element: <ElearnAttemptsPage /> },
      { path: 'qa', element: <ElearnQaPage /> },
      { path: 'leaderboard', element: <ElearnLeaderboardPage /> },
      { path: 'admins', element: <ElearnAccountsPage role="ADMIN" /> },
      { path: 'members', element: <ElearnAccountsPage role="MEMBER" /> },
      { path: 'students', element: <ElearnAccountsPage role="STUDENT" /> },
      { path: 'settings', element: <ElearnSettingsPage /> },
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
