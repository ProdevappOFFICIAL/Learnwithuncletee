import { useEffect, type ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { ElearnLink as Link } from '@/elearning/host';
import { PageMetadata } from '@/components/ui/PageMetadata';
import { ElearnLearnerProvider } from './auth/ElearnAuthContext';
import { ElearningStateProvider } from './state';
import { ElearningLayout } from './layout/ElearningLayout';
import { EmptyState } from './components/ElearningBits';
import { ElearnLoginPage, ElearnRegisterPage } from './pages/AuthPages';
import ElearningHomePage from './pages/HomePage';
import {
  LessonPage,
  StudyLibraryPage,
  SubjectPage,
  SubjectPastQuestionsPage,
  SubjectSyllabusPage,
  SubjectVideosPage,
} from './pages/StudyPages';
import { PracticeListPage, PracticeResultPage, PracticeRoomPage } from './pages/PracticePages';
import { VideoWatchPage, VideosLibraryPage } from './pages/VideoPages';
import PastQuestionsPage from './pages/PastQuestionsPage';
import {
  CbtCustomConfigurePage,
  CbtPresetConfigurePage,
  CbtPresetInstructionsPage,
  CbtPresetSubjectsPage,
  CbtResultPage,
  CbtRoomPage,
  CbtSubjectSelectPage,
} from './pages/CbtPages';
import { QaAskPage, QaDetailPage, QaFeedPage } from './pages/QaPages';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ElearningArticlePage, ElearningNewsPage } from './pages/NewsPages';
import { MyLearningPage } from './pages/MyLearningPage';
import { AiBuddyPage } from './pages/AiBuddyPage';
import { SearchPage } from './pages/SearchPage';

const ScrollToTopOnNavigate = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const WithMeta = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <>
    <PageMetadata title={title} description={description} />
    {children}
  </>
);

const ElearningNotFound = () => (
  <EmptyState
    icon="compass"
    title="Page not found"
    message="The Elearning page you are looking for does not exist. Try the study library or head back home."
  >
    <Link
      to="/elearning"
      className="inline-flex min-h-10 items-center rounded bg-brand-500 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
    >
      Elearning home
    </Link>
    <Link
      to="/elearning/study"
      className="inline-flex min-h-10 items-center rounded border border-line bg-white px-4 py-2 text-sm font-bold text-brand-800 hover:border-brand-500"
    >
      Study library
    </Link>
  </EmptyState>
);

/**
 * Learnwithuncletee Elearning sub-site (mounted at /elearning/*). Public
 * pages are server-rendered by Vike; data comes from the separate api-elearn
 * service (typed React Query hooks + SSR seeds).
 */
export const ElearningApp = () => (
  <ElearnLearnerProvider>
    <ElearningStateProvider>
      <ScrollToTopOnNavigate />
      <Routes>
        <Route element={<ElearningLayout />}>
          <Route
            index
            element={
              <WithMeta
                title="Elearning — Study Notes, Videos, CBT Practice & AI Study Help"
                description="Learnwithuncletee Elearning - free study notes, video lessons, CBT simulators, past questions, Ask & Answer and AI study help for JAMB, WAEC, NECO and UTME candidates."
              >
                <ElearningHomePage />
              </WithMeta>
            }
          />
          <Route
            path="login"
            element={
              <WithMeta
                title="Student Sign In"
                description="Sign in to your Learnwithuncletee Elearn student account to sync progress, bookmarks and CBT results."
              >
                <ElearnLoginPage />
              </WithMeta>
            }
          />
          <Route
            path="register"
            element={
              <WithMeta
                title="Create Student Account"
                description="Create a free Learnwithuncletee Elearn student account — separate from your school portal login."
              >
                <ElearnRegisterPage />
              </WithMeta>
            }
          />
          <Route
            path="study"
            element={
              <WithMeta
                title="Study Library"
                description="Browse UTME and WAEC study notes by subject - Mathematics, English, Sciences, Economics, Government and more."
              >
                <StudyLibraryPage />
              </WithMeta>
            }
          />
          <Route
            path="study/:subjectSlug"
            element={
              <WithMeta
                title="Subject Study Notes"
                description="Lessons, key points, worksheets and video lessons for this subject."
              >
                <SubjectPage />
              </WithMeta>
            }
          />
          <Route
            path="study/:subjectSlug/syllabus"
            element={
              <WithMeta
                title="Subject Syllabus"
                description="Lessons, key points and worked examples for this subject."
              >
                <SubjectSyllabusPage />
              </WithMeta>
            }
          />
          <Route
            path="study/:subjectSlug/past-questions"
            element={
              <WithMeta
                title="Subject Past Questions"
                description="Browse past questions for this subject by exam type, year, question type and topic."
              >
                <SubjectPastQuestionsPage />
              </WithMeta>
            }
          />
          <Route
            path="study/:subjectSlug/videos"
            element={
              <WithMeta
                title="Subject Tutorial Videos"
                description="Watch tutorial videos for this subject with worked examples."
              >
                <SubjectVideosPage />
              </WithMeta>
            }
          />
          <Route
            path="lessons/:slug"
            element={
              <WithMeta
                title="Lesson"
                description="Read clear, exam-focused lesson notes with learning objectives, key points and practice links."
              >
                <LessonPage />
              </WithMeta>
            }
          />
          <Route
            path="videos"
            element={
              <WithMeta
                title="Video Lessons"
                description="Watch short tutorial videos for UTME, WAEC and NECO subjects - filter by subject."
              >
                <VideosLibraryPage />
              </WithMeta>
            }
          />
          <Route
            path="videos/:slug"
            element={
              <WithMeta
                title="Video Lesson"
                description="Watch a video lesson with chapters, key explanations and related practice."
              >
                <VideoWatchPage />
              </WithMeta>
            }
          />
          <Route
            path="practice"
            element={
              <WithMeta
                title="CBT Practice Centre"
                description="Timed CBT practice for JAMB, WAEC, NECO and BECE with instant scoring, corrections and explanations."
              >
                <PracticeListPage />
              </WithMeta>
            }
          />
          <Route
            path="practice/:examId"
            element={
              <WithMeta
                title="CBT Practice"
                description="Start a timed CBT practice set and review every question with explanations after submitting."
              >
                <PracticeRoomPage />
              </WithMeta>
            }
          />
          <Route
            path="practice/:examId/room"
            element={
              <WithMeta
                title="CBT Room"
                description="Answer CBT questions under exam timing with a question palette and flag-for-review."
              >
                <PracticeRoomPage />
              </WithMeta>
            }
          />
          <Route
            path="practice/:examId/result"
            element={
              <WithMeta
                title="CBT Result"
                description="Review your CBT score, corrections and explanations for every question."
              >
                <PracticeResultPage />
              </WithMeta>
            }
          />
          <Route
            path="past-questions"
            element={
              <WithMeta
                title="Past Questions"
                description="JAMB, WAEC, NECO and other past questions with diagrams, answers and explanations, filtered by subject, exam type, year, question type and topic."
              >
                <PastQuestionsPage />
              </WithMeta>
            }
          />
          <Route
            path="cbt"
            element={
              <WithMeta
                title="CBT Simulator"
                description="Create a custom CBT: choose subjects and question counts, exam type, time and advanced filters."
              >
                <CbtSubjectSelectPage />
              </WithMeta>
            }
          />
          <Route
            path="cbt/custom/configure"
            element={
              <WithMeta
                title="Configure Custom CBT"
                description="Set exam type, time limit and advanced filters for your custom CBT."
              >
                <CbtCustomConfigurePage />
              </WithMeta>
            }
          />
          <Route
            path="cbt/session/:sessionId"
            element={
              <WithMeta
                title="CBT Session"
                description="Answer timed CBT questions with question palette, flagging and auto-submit."
              >
                <CbtRoomPage />
              </WithMeta>
            }
          />
          <Route
            path="cbt/session/:sessionId/result"
            element={
              <WithMeta
                title="CBT Result"
                description="Review your CBT score, corrections and explanations."
              >
                <CbtResultPage />
              </WithMeta>
            }
          />
          <Route
            path="cbt/:examTypeSlug"
            element={
              <WithMeta
                title="Exam CBT Simulator"
                description="Choose your subjects for a fixed JAMB, WAEC, NECO or other exam simulator."
              >
                <CbtPresetSubjectsPage />
              </WithMeta>
            }
          />
          <Route
            path="cbt/:examTypeSlug/configure"
            element={
              <WithMeta
                title="Configure Exam CBT"
                description="Configure exam year and advanced filters before starting a fixed CBT simulator."
              >
                <CbtPresetConfigurePage />
              </WithMeta>
            }
          />
          <Route
            path="cbt/:examTypeSlug/instructions"
            element={
              <WithMeta
                title="CBT Instructions"
                description="Read the standard exam instructions before starting your CBT."
              >
                <CbtPresetInstructionsPage />
              </WithMeta>
            }
          />
          <Route
            path="questions"
            element={
              <WithMeta
                title="Ask & Answer"
                description="Ask academic and school-based questions and get answers from teachers, classmates and the AI Study Buddy."
              >
                <QaFeedPage />
              </WithMeta>
            }
          />
          <Route
            path="questions/ask"
            element={
              <WithMeta
                title="Ask a Question"
                description="Post a question for Learnwithuncletee teachers and classmates."
              >
                <QaAskPage />
              </WithMeta>
            }
          />
          <Route
            path="questions/:slug"
            element={
              <WithMeta
                title="Question & Answers"
                description="Read answers from teachers, classmates and the AI Study Buddy."
              >
                <QaDetailPage />
              </WithMeta>
            }
          />
          <Route
            path="leaderboard"
            element={
              <WithMeta
                title="Leaderboard"
                description="Celebrate the most consistent learners — earn XP from CBT practice and completed lessons."
              >
                <LeaderboardPage />
              </WithMeta>
            }
          />
          <Route
            path="news"
            element={
              <WithMeta
                title="News & Study Tips"
                description="Exam updates, subject guides and practical study habits for secondary school pupils."
              >
                <ElearningNewsPage />
              </WithMeta>
            }
          />
          <Route
            path="news/:slug"
            element={
              <WithMeta
                title="Study Guide"
                description="Read practical study tips, exam guides and subject advice from Learnwithuncletee."
              >
                <ElearningArticlePage />
              </WithMeta>
            }
          />
          <Route
            path="me"
            element={
              <WithMeta
                title="My Learning"
                description="Track your completed lessons, saved topics and CBT results."
              >
                <MyLearningPage />
              </WithMeta>
            }
          />
          <Route
            path="ai"
            element={
              <WithMeta
                title="AI Study Buddy"
                description="Ask the AI Study Buddy to explain topics, solve problems, quiz you or plan your study."
              >
                <AiBuddyPage />
              </WithMeta>
            }
          />
          <Route
            path="search"
            element={
              <WithMeta
                title="Search"
                description="Search Elearning subjects, lessons, videos, past questions, Q&A and study guides."
              >
                <SearchPage />
              </WithMeta>
            }
          />
          <Route
            path="*"
            element={
              <WithMeta
                title="Page not found"
                description="The Elearning page you are looking for could not be found."
              >
                <ElearningNotFound />
              </WithMeta>
            }
          />
        </Route>
      </Routes>
    </ElearningStateProvider>
  </ElearnLearnerProvider>
);
