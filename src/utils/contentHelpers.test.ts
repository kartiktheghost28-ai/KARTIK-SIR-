import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompletionPercent,
  calculateQuizResult,
  extractYouTubeVideoId,
  filterContents,
  getGoogleDrivePreviewUrl,
  getLiveClassStatus,
  getVideoEmbedUrl,
  isBootstrappedAdminEmail,
  isSafeHttpUrl,
  makeSafeDocId,
  validateAnnouncementInput,
  validateContentInput,
  validateCourseInput,
} from './contentHelpers';
import type { ContentItem } from '../types';

test('admin email check enforces exact verified email', () => {
  assert.equal(isBootstrappedAdminEmail('kartiktheghost27@gmail.com', true), true);
  assert.equal(isBootstrappedAdminEmail('  KartikTheGhost27@gmail.com ', true), true);
  assert.equal(isBootstrappedAdminEmail('kartiktheghost27@gmail.com', false), false);
  assert.equal(isBootstrappedAdminEmail('student@gmail.com', true), false);
  assert.equal(isBootstrappedAdminEmail(null, true), false);
});

test('URL safety check allows http/https and rejects javascript/data schemes', () => {
  assert.equal(isSafeHttpUrl(''), true);
  assert.equal(isSafeHttpUrl('https://youtu.be/dQw4w9WgXcQ'), true);
  assert.equal(isSafeHttpUrl('http://example.com/notes.pdf'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('ftp://example.com/file'), false);
});

test('YouTube and video embed extraction works for watch, youtu.be, shorts, live', () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=abc123DEF45'), 'abc123DEF45');
  assert.equal(extractYouTubeVideoId('https://youtu.be/abc123DEF45'), 'abc123DEF45');
  assert.equal(extractYouTubeVideoId('https://youtube.com/live/xyz987ABC12?feature=share'), 'xyz987ABC12');
  assert.equal(extractYouTubeVideoId('https://example.com/video.mp4'), null);

  const ytEmbed = getVideoEmbedUrl('https://youtu.be/abc123DEF45');
  assert.deepEqual(ytEmbed, {
    kind: 'youtube',
    url: 'https://www.youtube-nocookie.com/embed/abc123DEF45?rel=0',
  });
  assert.equal(getVideoEmbedUrl('https://cdn.example.com/clip.mp4')?.kind, 'direct');
  assert.equal(getVideoEmbedUrl('javascript:alert(1)'), null);
});

test('Google Drive preview URL converts file sharing link properly', () => {
  assert.equal(
    getGoogleDrivePreviewUrl('https://drive.google.com/file/d/1AbC_dEf12345/view?usp=sharing'),
    'https://drive.google.com/file/d/1AbC_dEf12345/preview',
  );
  assert.equal(getGoogleDrivePreviewUrl('https://example.com/ch1.pdf'), 'https://example.com/ch1.pdf');
  assert.equal(getGoogleDrivePreviewUrl('https://example.com/page'), null);
});

test('live class status detects upcoming, live, ended, and unscheduled', () => {
  const start = Date.parse('2026-12-30T10:00:00Z');
  assert.equal(getLiveClassStatus('2026-12-30T10:00:00Z', 60, start - 60_000), 'upcoming');
  assert.equal(getLiveClassStatus('2026-12-30T10:00:00Z', 60, start + 10 * 60_000), 'live');
  assert.equal(getLiveClassStatus('2026-12-30T10:00:00Z', 60, start + 90 * 60_000), 'ended');
  assert.equal(getLiveClassStatus('', 60, start), 'unscheduled');
});

test('filterContents hides drafts from students and filters by type, course, query, bookmark', () => {
  const sample: ContentItem[] = [
    {
      id: 'c-1',
      courseId: 'physics',
      title: 'Optics Live Doubt Session',
      summary: 'Prism refraction Q&A',
      type: 'live',
      resourceUrl: 'https://meet.google.com/abc',
      body: '',
      durationMinutes: 60,
      scheduledAt: '',
      coverKey: 'live',
      instructor: 'Kartik',
      quizQuestions: [],
      published: true,
      createdBy: 'admin1',
    },
    {
      id: 'c-2',
      courseId: 'physics',
      title: 'Draft Formula Sheet',
      summary: 'Internal draft',
      type: 'pdf',
      resourceUrl: 'https://example.com/f.pdf',
      body: '',
      durationMinutes: 15,
      scheduledAt: '',
      coverKey: 'science',
      instructor: 'Kartik',
      quizQuestions: [],
      published: false,
      createdBy: 'admin1',
    },
    {
      id: 'c-3',
      courseId: 'coding',
      title: 'JavaScript Basics Video',
      summary: 'Variables and loops',
      type: 'video',
      resourceUrl: 'https://youtu.be/abc123DEF45',
      body: '',
      durationMinutes: 45,
      scheduledAt: '',
      coverKey: 'coding',
      instructor: 'Kartik',
      quizQuestions: [],
      published: true,
      createdBy: 'admin1',
    },
  ];

  assert.equal(filterContents(sample, { includeDrafts: false }).length, 2);
  assert.equal(filterContents(sample, { includeDrafts: true }).length, 3);
  assert.equal(filterContents(sample, { type: 'video', includeDrafts: false }).length, 1);
  assert.equal(filterContents(sample, { courseId: 'physics', includeDrafts: false }).length, 1);
  assert.equal(filterContents(sample, { query: 'optics', includeDrafts: false }).length, 1);
  assert.equal(
    filterContents(sample, {
      onlyBookmarked: true,
      bookmarkedIds: new Set(['c-3']),
      includeDrafts: false,
    }).length,
    1,
  );
});

test('quiz scoring and progress percentage calculate accurately', () => {
  const qs = [
    { question: '2 + 2 = ?', options: ['3', '4', '5'], correctIndex: 1 },
    { question: 'SI unit of force?', options: ['Watt', 'Newton', 'Joule'], correctIndex: 1 },
  ];
  assert.deepEqual(calculateQuizResult(qs, { 0: 1, 1: 0 }), {
    correct: 1,
    total: 2,
    percent: 50,
  });
  assert.equal(calculateCompletionPercent(3, 6), 50);
  assert.equal(calculateCompletionPercent(0, 0), 0);
  assert.equal(calculateCompletionPercent(10, 4), 100);
});

test('validation helpers reject bad inputs and accept clean payloads', () => {
  assert.equal(
    validateCourseInput({ title: 'Physics 12', description: 'Board prep', instructor: 'Kartik' }),
    null,
  );
  assert.ok(validateCourseInput({ title: 'A', description: '', instructor: 'Kartik' }));
  assert.ok(validateAnnouncementInput({ title: 'Hi', message: 'A' }));
  assert.equal(validateAnnouncementInput({ title: 'Class Alert', message: 'Starts at 7 PM' }), null);

  assert.ok(
    validateContentInput({
      courseId: 'p1',
      title: 'Unsafe Link',
      summary: '',
      type: 'video',
      resourceUrl: 'javascript:alert(1)',
      body: '',
      durationMinutes: 10,
      instructor: 'Kartik',
      quizQuestions: [],
    }),
  );
  assert.equal(
    validateContentInput({
      courseId: 'p1',
      title: 'Clean Quiz',
      summary: 'Test yourself',
      type: 'quiz',
      resourceUrl: '',
      body: '',
      durationMinutes: 10,
      instructor: 'Kartik',
      quizQuestions: [{ question: 'Capital of India?', options: ['Delhi', 'Mumbai'], correctIndex: 0 }],
    }),
    null,
  );
  assert.match(makeSafeDocId('course!@#'), /^[a-zA-Z0-9_-]+$/);
});
