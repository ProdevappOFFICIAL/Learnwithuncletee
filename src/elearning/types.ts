export type QuestionType = 'Objective' | 'Theory' | 'Practical';
export type QuestionFormat = 'MCQ_SINGLE' | 'MCQ_MULTIPLE' | 'FILL_BLANK' | 'THEORY' | 'PRACTICAL';

export interface TopicRef {
  id: string;
  name: string;
  slug: string;
}

export interface SharedContent {
  id: string;
  subjectId: string;
  subjectSlug?: string;
  subjectName?: string;
  title: string;
  caption?: string;
  body: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | string;
  questionCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SharedContentRef {
  id: string;
  title: string;
  caption?: string;
  body: string;
  status?: string;
}

export interface FillBlankConfig {
  blanks: Array<{
    id: string;
    accepted: string[];
    ignoreCase?: boolean;
    numeric?: boolean;
    tolerance?: number;
  }>;
}

export interface MultiSelectConfig {
  correctIndexes: number[];
}

export interface ExamYear {
  id: string;
  examTypeId: string;
  examSchoolId?: string | null;
  examSchoolName?: string;
  examSchoolSlug?: string;
  label?: string;
  year: number | string;
  questionCount?: number;
}

export interface ExamSchool {
  id: string;
  examTypeId: string;
  name: string;
  slug: string;
  order: number;
  isActive: boolean;
  years?: ExamYear[];
  yearCount?: number;
  questionCount?: number;
}

export interface SimulatorConfig {
  subjectCount?: number;
  mandatorySubjectSlugs?: string[];
  questionsPerSubject?: number;
  durationMins?: number;
  instructions?: string;
}

export interface ExamType {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  order: number;
  isActive: boolean;
  showOnHome: boolean;
  usesExamSchools?: boolean;
  schools?: ExamSchool[];
  simulatorConfig?: SimulatorConfig | null;
  yearCount?: number;
  questionCount?: number;
  years?: ExamYear[];
}

export interface ElearningSubject {
  id?: string;
  slug: string;
  name: string;
  icon?: string | null;
  gradient: string;
  description: string;
  lessonCount?: number;
  videoCount?: number;
  questionCount?: number;
}

export interface Topic {
  id: string;
  subjectId: string;
  subjectSlug?: string;
  subjectName?: string;
  name: string;
  slug: string;
  description: string;
  order: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | string;
  questionCount?: number;
  createdAt?: string;
  updatedAt?: string;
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
  subjectIcon?: string | null;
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
  durationMins: number;
  views: number;
  description: string;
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
  subjectIcon?: string | null;
  examTypeSlug?: string;
  examTypeName?: string;
  examYear?: number | string | null;
  year?: number | string | null;
  examYearLabel?: string;
  examSchoolId?: string | null;
  examSchoolName?: string;
  questionType?: QuestionType;
  questionFormat?: QuestionFormat;
  questionFormatLabel?: string;
  answerConfig?: FillBlankConfig | MultiSelectConfig | Record<string, any> | null;
  blankIds?: string[];
  topicId?: string | null;
  topicIds?: string[];
  topics?: TopicRef[];
  topic: string;
  topicSlug?: string;
  sharedContentId?: string | null;
  sharedContent?: SharedContentRef | null;
  question: string;
  options: string[];
  diagramUrl?: string | null;
  /** Omitted in the CBT room until the attempt is submitted. */
  answer?: number | null;
  answerIndex?: number | null;
  modelAnswer?: string;
  explanation?: string;
  difficulty?: string;
  chosen?: any;
  order?: number;
  sessionOrder?: number;
  status?: string;
}

export interface PracticeExam {
  id: string;
  title: string;
  body: 'JAMB' | 'WAEC' | 'NECO' | 'BECE' | 'School';
  description: string;
  subjectSlugs: string[];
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
  examTypeId?: string;
  examTypeSlug: string;
  examTypeName: string;
  examYearId?: string;
  examYear?: number | string | null;
  year: number | string | null;
  examYearLabel?: string;
  examSchoolId?: string | null;
  examSchoolName?: string;
  subjectId?: string;
  subjectSlug: string;
  subjectName?: string;
  subjectIcon?: string | null;
  questionType: QuestionType;
  questionFormat?: QuestionFormat;
  questionFormatLabel?: string;
  answerConfig?: FillBlankConfig | MultiSelectConfig | Record<string, any> | null;
  blankIds?: string[];
  topicId?: string | null;
  topicIds?: string[];
  topics?: TopicRef[];
  topic: string;
  topicSlug?: string;
  sharedContentId?: string | null;
  sharedContent?: SharedContentRef | null;
  question: string;
  options: string[];
  answer?: number | null;
  answerIndex?: number | null;
  modelAnswer?: string;
  explanation: string;
  diagramUrl?: string | null;
  difficulty?: string;
  order?: number;
  status?: string;
}

export interface PastQuestionsResponse {
  items: PastQuestion[];
  meta: { total: number; page: number; limit: number; pages: number };
  facets: {
    examTypes: ExamType[];
    topics: string[];
  };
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
  xp: number;
  cbtCount: number;
  accuracy: number;
  streak: number;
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
  icon?: string | null;
  gradient: string;
  coverUrl?: string | null;
  body: string;
  status?: string;
}

export interface UpcomingExam {
  id: string;
  title: string;
  body: string;
  date: string;
  daysLeft: number;
  icon?: string | null;
}

export interface ElearnHomeData {
  examTypes: ExamType[];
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
    questions: number;
    threads: number;
    articles: number;
  };
}

export interface ElearnBootstrap {
  examTypes: ExamType[];
  subjects: ElearningSubject[];
  upcomingExams: UpcomingExam[];
  counts: {
    subjects: number;
    lessons: number;
    videos: number;
    practiceSets: number;
    questions: number;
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
  mode?: 'CUSTOM' | 'PRESET';
  status?: string;
  percent: number;
  score: number;
  total: number;
  timeSpentSec: number;
  date: string;
  answers: Record<string, any>;
  xpEarned?: number;
  saved?: boolean;
  durationMins?: number;
  questions: PracticeQuestion[];
  examType?: { id: string; slug: string; name: string; icon?: string } | null;
  subjects?: Array<{ subjectId: string; subjectSlug: string; subjectName: string; subjectIcon?: string; count: number }>;
  config?: {
    examTypeSlug?: string;
    examTypeName?: string;
    yearStrategy?: string;
    years?: number[];
    maxPerYear?: number | null;
    difficulty?: string | null;
    topic?: string | null;
    instructions?: string;
  };
}

export interface CbtSessionQuestion extends PracticeQuestion {
  order?: number;
  chosenOption?: number | null;
  flagged?: boolean;
}

export interface CbtSessionInProgress {
  id: string;
  mode: 'CUSTOM' | 'PRESET';
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED';
  examType: { id: string; slug: string; name: string; icon?: string };
  durationMins: number;
  questionCount: number;
  startedAt: string;
  expiresAt: string;
  serverNow?: string;
  subjects: Array<{ subjectId: string; subjectSlug: string; subjectName: string; subjectIcon?: string; count: number }>;
  config: Record<string, unknown>;
  instructions?: string;
  questions: CbtSessionQuestion[];
  result?: PracticeResult;
}

export interface CbtSessionStart {
  id: string;
  accessToken: string;
  mode: 'CUSTOM' | 'PRESET';
  status: 'IN_PROGRESS';
  examType: { id: string; slug: string; name: string; icon?: string };
  durationMins: number;
  questionCount: number;
  startedAt: string;
  expiresAt: string;
  subjects: Array<{ subjectId: string; subjectSlug: string; subjectName: string; subjectIcon?: string; count: number }>;
  config: Record<string, unknown>;
  instructions?: string;
  questions: CbtSessionQuestion[];
}

export interface ElearnMeOverview {
  user: {
    id: string;
    name: string;
    email: string;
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
