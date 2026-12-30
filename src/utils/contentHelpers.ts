import type { ContentItem, ContentType, CoverKey, QuizQuestion } from '../types';
import { ADMIN_EMAIL } from '../types';

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  live: 'Live Class',
  video: 'Video Lecture',
  pdf: 'PDF Notes',
  audio: 'Audio Lecture',
  article: 'Article',
  image: 'Visual Note',
  quiz: 'Practice Quiz',
};

export const CONTENT_TYPES: ContentType[] = [
  'live',
  'video',
  'pdf',
  'audio',
  'article',
  'image',
  'quiz',
];

export const COVER_ASSETS: Record<
  CoverKey,
  { label: string; src: string | null; bgClass: string; textClass: string }
> = {
  hero: {
    label: 'Study Desk',
    src: '/src/assets/images/hero_learning_hub_1798626931691.jpg',
    bgClass: 'bg-[#E2E8F0]',
    textClass: 'text-[#0F172A]',
  },
  science: {
    label: 'Science & Notes',
    src: '/src/assets/images/course_science_notes_1798626931055.jpg',
    bgClass: 'bg-[#E8EEF5]',
    textClass: 'text-[#0F172A]',
  },
  coding: {
    label: 'Tech Studio',
    src: '/src/assets/images/course_coding_studio_1798626931693.jpg',
    bgClass: 'bg-[#E2E8F0]',
    textClass: 'text-[#0F172A]',
  },
  live: {
    label: 'Live Session',
    src: '/src/assets/images/course_live_class_1798626932849.jpg',
    bgClass: 'bg-[#DBEAFE]',
    textClass: 'text-[#0F172A]',
  },
  cobalt: {
    label: 'Royal Blue',
    src: null,
    bgClass: 'bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A]',
    textClass: 'text-white',
  },
  slate: {
    label: 'Deep Slate',
    src: null,
    bgClass: 'bg-gradient-to-br from-[#0F172A] to-[#334155]',
    textClass: 'text-white',
  },
};

export function isBootstrappedAdminEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined,
): boolean {
  if (!email || emailVerified !== true) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function isSafeHttpUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true;
  if (value.length > 1000) return false;
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const value = rawUrl.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
        return /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getVideoEmbedUrl(rawUrl: string): { kind: 'youtube' | 'direct' | 'external'; url: string } | null {
  const value = rawUrl.trim();
  if (!value || !isSafeHttpUrl(value)) return null;
  const ytId = extractYouTubeVideoId(value);
  if (ytId) {
    return { kind: 'youtube', url: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0` };
  }
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(value)) {
    return { kind: 'direct', url: value };
  }
  return { kind: 'external', url: value };
}

export function getGoogleDrivePreviewUrl(rawUrl: string): string | null {
  const value = rawUrl.trim();
  if (!value || !isSafeHttpUrl(value)) return null;
  const match = value.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (match && match[1]) {
    return `https://drive.google.com/file/d/${match[1]}/preview`;
  }
  if (/\.pdf(\?.*)?$/i.test(value)) {
    return value;
  }
  return null;
}

export type LiveStatus = 'live' | 'upcoming' | 'ended' | 'unscheduled';

export function getLiveClassStatus(
  scheduledAt: string,
  durationMinutes: number,
  nowMs: number = Date.now(),
): LiveStatus {
  if (!scheduledAt || !scheduledAt.trim()) return 'unscheduled';
  const startMs = Date.parse(scheduledAt);
  if (Number.isNaN(startMs)) return 'unscheduled';
  const durMs = Math.max(15, Math.min(1440, durationMinutes || 60)) * 60 * 1000;
  const endMs = startMs + durMs;
  if (nowMs >= startMs && nowMs <= endMs) return 'live';
  if (nowMs < startMs) return 'upcoming';
  return 'ended';
}

export function formatScheduleLabel(scheduledAt: string): string {
  if (!scheduledAt) return 'Flexible schedule';
  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime())) return 'Flexible schedule';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return 'Self-paced';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = Math.round(minutes % 60);
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function makeSafeDocId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'item';
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${cleanPrefix}-${ts}-${rand}`.slice(0, 128);
}

export function filterContents(
  items: ContentItem[],
  options: {
    type?: ContentType | 'all';
    courseId?: string | 'all';
    query?: string;
    includeDrafts?: boolean;
    bookmarkedIds?: Set<string>;
    onlyBookmarked?: boolean;
  },
): ContentItem[] {
  const q = (options.query ?? '').trim().toLowerCase();
  return items.filter((item) => {
    if (!options.includeDrafts && !item.published) return false;
    if (options.onlyBookmarked && !options.bookmarkedIds?.has(item.id)) return false;
    if (options.type && options.type !== 'all' && item.type !== options.type) return false;
    if (options.courseId && options.courseId !== 'all' && item.courseId !== options.courseId) return false;
    if (q) {
      const hay = `${item.title} ${item.summary} ${item.instructor} ${CONTENT_TYPE_LABELS[item.type]}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function calculateQuizResult(
  questions: QuizQuestion[],
  selectedAnswers: Record<number, number>,
): { correct: number; total: number; percent: number } {
  const total = questions.length;
  if (total === 0) return { correct: 0, total: 0, percent: 0 };
  let correct = 0;
  questions.forEach((q, idx) => {
    if (selectedAnswers[idx] === q.correctIndex) {
      correct += 1;
    }
  });
  return {
    correct,
    total,
    percent: Math.round((correct / total) * 100),
  };
}

export function calculateCompletionPercent(completedCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  const clamped = Math.max(0, Math.min(completedCount, totalCount));
  return Math.round((clamped / totalCount) * 100);
}

export function validateCourseInput(input: {
  title: string;
  description: string;
  instructor: string;
}): string | null {
  const title = input.title.trim();
  const desc = input.description.trim();
  const instructor = input.instructor.trim();
  if (title.length < 2 || title.length > 100) return 'Course title must be 2 to 100 characters.';
  if (desc.length > 400) return 'Description cannot exceed 400 characters.';
  if (instructor.length < 1 || instructor.length > 80) return 'Instructor name must be 1 to 80 characters.';
  return null;
}

export function validateContentInput(input: {
  courseId: string;
  title: string;
  summary: string;
  type: ContentType;
  resourceUrl: string;
  body: string;
  durationMinutes: number;
  instructor: string;
  quizQuestions: QuizQuestion[];
}): string | null {
  if (!input.courseId.trim()) return 'Please select a course or batch first.';
  const title = input.title.trim();
  if (title.length < 2 || title.length > 140) return 'Title must be 2 to 140 characters.';
  if (input.summary.trim().length > 600) return 'Summary cannot exceed 600 characters.';
  if (input.body.length > 20000) return 'Article / notes content cannot exceed 20,000 characters.';
  if (input.instructor.trim().length < 1 || input.instructor.trim().length > 80) {
    return 'Instructor name must be 1 to 80 characters.';
  }
  if (!isSafeHttpUrl(input.resourceUrl)) {
    return 'Resource link must be a valid http:// or https:// URL.';
  }
  if (Number.isNaN(input.durationMinutes) || input.durationMinutes < 0 || input.durationMinutes > 1440) {
    return 'Duration must be between 0 and 1440 minutes.';
  }
  if ((input.type === 'live' || input.type === 'video' || input.type === 'audio' || input.type === 'image') && !input.resourceUrl.trim()) {
    return `Please paste a valid link for this ${CONTENT_TYPE_LABELS[input.type].toLowerCase()}.`;
  }
  if (input.type === 'pdf' && !input.resourceUrl.trim() && !input.body.trim()) {
    return 'Add a PDF link or write notes content.';
  }
  if (input.type === 'article' && input.body.trim().length < 10) {
    return 'Write at least 10 characters for an article lesson.';
  }
  if (input.type === 'quiz') {
    if (input.quizQuestions.length === 0) return 'Add at least 1 quiz question.';
    if (input.quizQuestions.length > 10) return 'A quiz can have at most 10 questions.';
    for (let i = 0; i < input.quizQuestions.length; i += 1) {
      const q = input.quizQuestions[i];
      if (!q.question.trim() || q.question.length > 300) {
        return `Question ${i + 1} must be 1 to 300 characters.`;
      }
      if (q.options.length < 2 || q.options.length > 6 || q.options.some((o) => !o.trim())) {
        return `Question ${i + 1} needs 2 to 6 non-empty options.`;
      }
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        return `Question ${i + 1} has an invalid correct answer index.`;
      }
    }
  }
  return null;
}

export function validateAnnouncementInput(input: { title: string; message: string }): string | null {
  const title = input.title.trim();
  const message = input.message.trim();
  if (title.length < 2 || title.length > 120) return 'Notice title must be 2 to 120 characters.';
  if (message.length < 2 || message.length > 2000) return 'Notice message must be 2 to 2000 characters.';
  return null;
}
