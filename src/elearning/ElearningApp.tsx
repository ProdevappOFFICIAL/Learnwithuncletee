import { useEffect, type ReactNode } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { ElearningStateProvider } from './state';
import { ElearnLearnerProvider } from './auth/ElearnAuthContext';
import { ElearningLayout } from './layout/ElearningLayout';
import { EmptyState } from './components/ElearningBits';
import { ElearnLoginPage, ElearnRegisterPage } from './pages/AuthPages';
import ElearningHomePage from './pages/HomePage';
import { LessonPage, StudyLibraryPage, SubjectPage } from './pages/StudyPages';
import {
  PracticeListPage,
  PracticeResultPage,
  PracticeRoomPage,
} from './pages/PracticePages';
import { VideoWatchPage, VideosLibraryPage } from './pages/VideoPages';
import { PastQuestionsPage } from './pages/PastQuestionsPage';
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

const Page = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <ElearningLayout title={title} description={description}>
    {children}
  </ElearningLayout>
);

const ElearningNotFound = () => (
  <EmptyState
    emoji="🧭"
    title="Page not found"
    message="The Elearning page you are looking for does not exist. Try the study library or head back home."
  >
    <Link
      to="/elearning"
      className="inline-flex min-h-10 items-center rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white"
    >
      Elearning home
    </Link>
    <Link
      to="/elearning/study"
      className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 text-xs font-extrabold text-emerald-800"
    >
      Study library
    </Link>
  </EmptyState>
);

/**
 * Learnwithuncletee Elearning sub-site. Mounted at /elearning/* on the public
 * Vike page so every Elearning URL is server-rendered, indexable and shareable.
 * Phase 1 is UI-first with typed mock content and device-local progress.
 */
export const ElearningApp = () => (
  <ElearnLearnerProvider>
    <ElearningStateProvider>
      <ScrollToTopOnNavigate />
      <Routes>
        <Route
          path="login"
          element={
            <Page
              title="Student Sign In"
              description="Sign in to your Learnwithuncletee Elearn student account to sync progress, bookmarks and CBT results."
            >
              <ElearnLoginPage />
            </Page>
          }
        />
        <Route
          path="register"
          element={
            <Page
              title="Create Student Account"
              description="Create a free Learnwithuncletee Elearn student account — separate from your school portal login."
            >
              <ElearnRegisterPage />
            </Page>
          }
        />
        <Route
          path="/"
          element={
            <Page
              title="Elearning"
              description="Learnwithuncletee Elearning — free study notes, video lessons, CBT practice, past questions, Ask & Answer and AI study help for JSS 1 to SSS 3 pupils."
            >
              <ElearningHomePage />
            </Page>
          }
        />
      <Route
        path="study"
        element={
          <Page
            title="Study Library"
            description="Browse JSS and SSS study notes by class and subject — Mathematics, English, Sciences, Economics, Government and more."
          >
            <StudyLibraryPage />
          </Page>
        }
      />
      <Route
        path="study/:subjectSlug"
        element={
          <Page
            title="Subject Study Notes"
            description="Lessons, key points, worksheets and video lessons for this subject, grouped by class."
          >
            <SubjectPage />
          </Page>
        }
      />
      <Route
        path="lessons/:slug"
        element={
          <Page
            title="Lesson"
            description="Read clear, exam-focused lesson notes with learning objectives, key points and practice links."
          >
            <LessonPage />
          </Page>
        }
      />
      <Route
        path="videos"
        element={
          <Page
            title="Video Lessons"
            description="Watch short video lessons for JSS and SSS subjects — filter by subject and class."
          >
            <VideosLibraryPage />
          </Page>
        }
      />
      <Route
        path="videos/:slug"
        element={
          <Page
            title="Video Lesson"
            description="Watch a video lesson with chapters, key explanations and related practice."
          >
            <VideoWatchPage />
          </Page>
        }
      />
      <Route
        path="practice"
        element={
          <Page
            title="CBT Practice Centre"
            description="Timed CBT practice for JAMB, WAEC, NECO, BECE and class tests with instant scoring, corrections and explanations."
          >
            <PracticeListPage />
          </Page>
        }
      />
      <Route
        path="practice/:examId"
        element={
          <Page
            title="CBT Practice"
            description="Start a timed CBT practice set and review every question with explanations after submitting."
          >
            <PracticeRoomPage />
          </Page>
        }
      />
      <Route
        path="practice/:examId/room"
        element={
          <Page
            title="CBT Room"
            description="Answer CBT questions under exam timing with a question palette and flag-for-review."
          >
            <PracticeRoomPage />
          </Page>
        }
      />
      <Route
        path="practice/:examId/result"
        element={
          <Page
            title="CBT Result"
            description="Review your CBT score, corrections and explanations for every question."
          >
            <PracticeResultPage />
          </Page>
        }
      />
      <Route
        path="past-questions"
        element={
          <Page
            title="Past Questions"
            description="WAEC, NECO, JAMB and BECE past questions with answers and clear explanations, filtered by subject and year."
          >
            <PastQuestionsPage />
          </Page>
        }
      />
      <Route
        path="questions"
        element={
          <Page
            title="Ask & Answer"
            description="Ask academic and school-based questions and get answers from teachers, classmates and the AI Study Buddy."
          >
            <QaFeedPage />
          </Page>
        }
      />
      <Route
        path="questions/ask"
        element={
          <Page
            title="Ask a Question"
            description="Post a question for Learnwithuncletee teachers and classmates."
          >
            <QaAskPage />
          </Page>
        }
      />
      <Route
        path="questions/:slug"
        element={
          <Page
            title="Question & Answers"
            description="Read answers from teachers, classmates and the AI Study Buddy."
          >
            <QaDetailPage />
          </Page>
        }
      />
      <Route
        path="leaderboard"
        element={
          <Page
            title="Leaderboard"
            description="Celebrate the most consistent learners — earn XP from CBT practice and completed lessons."
          >
            <LeaderboardPage />
          </Page>
        }
      />
      <Route
        path="news"
        element={
          <Page
            title="News & Study Tips"
            description="Exam updates, subject guides and practical study habits for secondary school pupils."
          >
            <ElearningNewsPage />
          </Page>
        }
      />
      <Route
        path="news/:slug"
        element={
          <Page
            title="Study Guide"
            description="Read practical study tips, exam guides and subject advice from Learnwithuncletee."
          >
            <ElearningArticlePage />
          </Page>
        }
      />
      <Route
        path="me"
        element={
          <Page
            title="My Learning"
            description="Track your completed lessons, saved topics and CBT results."
          >
            <MyLearningPage />
          </Page>
        }
      />
      <Route
        path="ai"
        element={
          <Page
            title="AI Study Buddy"
            description="Ask the AI Study Buddy to explain topics, solve problems, quiz you or plan your study."
          >
            <AiBuddyPage />
          </Page>
        }
      />
      <Route
        path="search"
        element={
          <Page
            title="Search"
            description="Search Elearning subjects, lessons, videos, past questions, Q&A and study guides."
          >
            <SearchPage />
          </Page>
        }
      />
      <Route
        path="*"
        element={
          <Page title="Page not found">
            <ElearningNotFound />
          </Page>
        }
      />
    </Routes>
    </ElearningStateProvider>
  </ElearnLearnerProvider>
);
