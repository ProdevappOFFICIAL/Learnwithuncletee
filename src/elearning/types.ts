export interface SchoolClass {
  slug: string;
  name: string;
  level: 'Junior' | 'Senior';
}

export interface ElearningSubject {
  slug: string;
  name: string;
  emoji: string;
  gradient: string;
  description: string;
  classSlugs: string[];
}

export interface LessonResource {
  label: string;
  type: 'pdf' | 'note' | 'worksheet' | 'video';
}

export interface Lesson {
  slug: string;
  subjectSlug: string;
  classSlugs: string[];
  title: string;
  summary: string;
  unit: string;
  durationMins: number;
  objectives: string[];
  content: string[];
  keyPoints: string[];
  resources: LessonResource[];
}

export interface VideoLesson {
  slug: string;
  title: string;
  subjectSlug: string;
  classSlugs: string[];
  durationMins: number;
  views: number;
  description: string;
  emoji: string;
  gradient: string;
  chapters: Array<{ at: string; label: string }>;
}

export interface PracticeQuestion {
  id: string;
  subjectSlug: string;
  topic: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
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
}

export interface PastQuestion {
  id: string;
  examBody: 'JAMB' | 'WAEC' | 'NECO' | 'BECE';
  year: number;
  subjectSlug: string;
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
}

export interface QaThread {
  slug: string;
  title: string;
  body: string;
  category: 'Academic' | 'School-based';
  subjectSlug: string;
  author: string;
  authorRole: string;
  createdAt: string;
  views: number;
  upvotes: number;
  tags: string[];
  answers: QaAnswer[];
}

export interface LeaderboardEntry {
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
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readMins: number;
  emoji: string;
  gradient: string;
  body: string[];
}

export interface UpcomingExam {
  id: string;
  title: string;
  body: string;
  date: string;
  daysLeft: number;
  emoji: string;
}
