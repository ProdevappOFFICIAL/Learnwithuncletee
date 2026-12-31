export interface SchoolClass {
  slug: string;
  name: string;
  level: 'Junior' | 'Senior';
}

export interface ElearningSubject {
  id?: string;
  slug: string;
  name: string;
  emoji?: string;
  icon?: string | null;
  gradient: string;
  description: string;
  classSlugs: string[];
}

export interface LessonResource {
  label: string;
  type: string;
}

export interface Lesson {
  id?: string;
  slug: string;
  subjectSlug: string;
  subjectName?: string;
  subjectEmoji?: string;
  subjectIcon?: string | null;
  classSlugs: string[];
  title: string;
  summary: string;
  unit: string;
  durationMins: number;
  objectives: string[];
  content: string[];
  keyPoints: string[];
  resources: LessonResource[];
  status?: string;
}

export interface ElearnLessonDetail extends Lesson {
  prevLesson: { slug: string; title: string } | null;
  nextLesson: { slug: string; title: string } | null;
}

export interface VideoLesson {
  id?: string;
  slug: string;
  title: string;
  subjectSlug: string;
  subjectName?: string;
  subjectIcon?: string | null;
  icon?: string | null;
  classSlugs: string[];
  durationMins: number;
  views: number;
  description: string;
  emoji?: string;
  gradient: string;
  videoUrl?: string | null;
  status?: string;
  chapters: Array<{ at: string; label: string; atSeconds?: number }>;
}

export interface ElearnVideoDetail extends VideoLesson {
  related: VideoLesson[];
}

export interface PracticeQuestion {
  id: string;
  subjectSlug: string;
  subjectName?: string;
  subjectEmoji?: string;
  subjectIcon?: string | null;
  classSlugs?: string[];
  kind?: 'PRACTICE' | 'PAST';
  topic: string;
  question: string;
  options: string[];
  /** Omitted in the CBT room until the attempt is submitted. */
  answer?: number;
  explanation?: string;
  difficulty?: string;
  chosen?: number | null;
}

export interface PracticeExam {
  id: string;
  title: string;
  body: 'JAMB' | 'WAEC' | 'NECO' | 'BECE' | 'School';
  description: string;
  subjectSlugs: string[];
  classSlugs: string[];
  durationMins: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  questionIds: string[];
  attempts: number;
  passMark?: number;
  status?: string;
  questionCount?: number;
}

export interface PracticeExamDetail extends PracticeExam {
  questions: PracticeQuestion[];
}

export interface PastQuestion {
  id: string;
  examBody: 'JAMB' | 'WAEC' | 'NECO' | 'BECE';
  year: number;
  subjectSlug: string;
  subjectName?: string;
  subjectEmoji?: string;
  subjectIcon?: string | null;
  topic: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface QaAnswer {
  id: string;
  author: string;
  role: string;
  tone: string;
  body: string;
  upvotes: number;
  createdAt: string;
  accepted?: boolean;
  teacher?: boolean;
  ai?: boolean;
  hidden?: boolean;
}

export interface QaThread {
  id?: string;
  slug: string;
  title: string;
  body: string;
  category: 'Academic' | 'School-based';
  subjectSlug: string;
  subjectName?: string;
  subjectIcon?: string | null;
  author: string;
  authorRole: string;
  createdAt: string;
  views: number;
  upvotes: number;
  tags: string[];
  answers: QaAnswer[];
  status?: string;
}

export interface LeaderboardEntry {
  userId?: string;
  name: string;
  className: string;
  xp: number;
  cbtCount: number;
  accuracy: number;
  streak: number;
  badge: string;
  tone: string;
}

export interface ElearningArticle {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readMins: number;
  emoji?: string;
  icon?: string | null;
  gradient: string;
  body: string[];
  status?: string;
}

export interface UpcomingExam {
  id: string;
  title: string;
  body: string;
  date: string;
  daysLeft: number;
  emoji?: string;
  icon?: string | null;
}

export interface ElearnHomeData {
  classes: SchoolClass[];
  subjects: ElearningSubject[];
  lessons: Lesson[];
  videos: VideoLesson[];
  practiceExams: PracticeExam[];
  upcomingExams: UpcomingExam[];
  qaThreads: QaThread[];
  leaderboard: LeaderboardEntry[];
  articles: ElearningArticle[];
  stats: {
    subjects: number;
    lessons: number;
    videos: number;
    practiceSets: number;
    threads: number;
    articles: number;
  };
}

export interface ElearnBootstrap {
  classes: SchoolClass[];
  subjects: ElearningSubject[];
  upcomingExams: UpcomingExam[];
  counts: {
    subjects: number;
    lessons: number;
    videos: number;
    practiceSets: number;
    pastQuestions: number;
    threads: number;
    articles: number;
  };
}

export interface ElearnSubjectDetail {
  subject: ElearningSubject;
  lessons: Lesson[];
  videos: VideoLesson[];
  pastQuestionsCount: number;
}

export interface PracticeResult {
  id: string;
  examId: string;
  examTitle: string;
  score: number;
  total: number;
  percent: number;
  timeSpentSec: number;
  date: string;
  answers: Record<string, number>;
  xpEarned?: number;
  saved?: boolean;
  questions: PracticeQuestion[];
}

export interface ElearnMeOverview {
  user: {
    id: string;
    name: string;
    email: string;
    classSlug?: string | null;
    className?: string | null;
  };
  completedLessons: string[];
  bookmarks: string[];
  results: PracticeResult[];
}

export interface ElearningSearchResults {
  subjects: ElearningSubject[];
  lessons: Lesson[];
  videos: VideoLesson[];
  pastQuestions: PastQuestion[];
  threads: QaThread[];
  articles: ElearningArticle[];
}
