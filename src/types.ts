export type UserRole = 'admin' | 'student';

export type ContentType =
  | 'live'
  | 'video'
  | 'pdf'
  | 'audio'
  | 'article'
  | 'image'
  | 'quiz';

export type CoverKey = 'science' | 'coding' | 'live' | 'hero' | 'cobalt' | 'slate';

export type AnnouncementPriority = 'normal' | 'important';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  createdAt?: unknown;
  lastLoginAt?: unknown;
}

export interface UserProgress {
  contentId: string;
  completed: boolean;
  bookmarked: boolean;
  quizScore: number; // -1 if quiz not attempted yet, otherwise 0-100
  updatedAt?: unknown;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructor: string;
  coverKey: CoverKey;
  published: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContentItem {
  id: string;
  courseId: string;
  title: string;
  summary: string;
  type: ContentType;
  resourceUrl: string;
  body: string;
  durationMinutes: number;
  scheduledAt: string;
  coverKey: CoverKey;
  instructor: string;
  quizQuestions: QuizQuestion[];
  published: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  priority: AnnouncementPriority;
  pinned: boolean;
  published: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppTab = 'home' | 'library' | 'notices' | 'admin' | 'profile';

export const ADMIN_EMAIL = 'kartiktheghost27@gmail.com';
