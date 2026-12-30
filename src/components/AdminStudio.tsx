import { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  Announcement,
  AnnouncementPriority,
  ContentItem,
  ContentType,
  Course,
  CoverKey,
  QuizQuestion,
  UserProfile,
} from '../types';
import {
  listRegisteredUsers,
  removeAnnouncement,
  removeContentItem,
  removeCourse,
  saveAnnouncement,
  saveContentItem,
  saveCourse,
  seedStarterContent,
} from '../services/firestoreService';
import {
  CONTENT_TYPE_LABELS,
  CONTENT_TYPES,
  COVER_ASSETS,
  extractYouTubeVideoId,
  formatDuration,
  getGoogleDrivePreviewUrl,
  validateAnnouncementInput,
  validateContentInput,
  validateCourseInput,
} from '../utils/contentHelpers';

interface AdminStudioProps {
  adminUser: UserProfile;
  courses: Course[];
  contents: ContentItem[];
  announcements: Announcement[];
  initialEditItem: ContentItem | null;
  onClearInitialEdit: () => void;
  onNotify: (message: string) => void;
}

type AdminSection = 'content' | 'courses' | 'notices' | 'users';

const COVER_KEYS: CoverKey[] = ['live', 'science', 'coding', 'hero', 'cobalt', 'slate'];

function emptyQuestion(): QuizQuestion {
  return {
    question: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
  };
}

export function AdminStudio({
  adminUser,
  courses,
  contents,
  announcements,
  initialEditItem,
  onClearInitialEdit,
  onNotify,
}: AdminStudioProps) {
  const [section, setSection] = useState<AdminSection>('content');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Content form state
  const [editingContentId, setEditingContentId] = useState<string | undefined>(undefined);
  const [cCourseId, setCCourseId] = useState(courses[0]?.id ?? '');
  const [cTitle, setCTitle] = useState('');
  const [cSummary, setCSummary] = useState('');
  const [cType, setCType] = useState<ContentType>('video');
  const [cUrl, setCUrl] = useState('');
  const [cBody, setCBody] = useState('');
  const [cDuration, setCDuration] = useState('30');
  const [cScheduledAt, setCScheduledAt] = useState('');
  const [cCoverKey, setCCoverKey] = useState<CoverKey>('live');
  const [cInstructor, setCInstructor] = useState(adminUser.displayName || 'Admin');
  const [cQuiz, setCQuiz] = useState<QuizQuestion[]>([emptyQuestion()]);
  const [cPublished, setCPublished] = useState(true);
  const [showContentForm, setShowContentForm] = useState(false);

  // Course form state
  const [editingCourseId, setEditingCourseId] = useState<string | undefined>(undefined);
  const [kTitle, setKTitle] = useState('');
  const [kDesc, setKDesc] = useState('');
  const [kInstructor, setKInstructor] = useState(adminUser.displayName || 'Admin');
  const [kCoverKey, setKCoverKey] = useState<CoverKey>('science');
  const [kPublished, setKPublished] = useState(true);
  const [showCourseForm, setShowCourseForm] = useState(false);

  // Notice form state
  const [editingNoticeId, setEditingNoticeId] = useState<string | undefined>(undefined);
  const [nTitle, setNTitle] = useState('');
  const [nMessage, setNMessage] = useState('');
  const [nPriority, setNPriority] = useState<AnnouncementPriority>('normal');
  const [nPinned, setNPinned] = useState(false);
  const [nPublished, setNPublished] = useState(true);
  const [showNoticeForm, setShowNoticeForm] = useState(false);

  // Users directory state
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersLoaded, setUsersLoaded] = useState(false);

  useEffect(() => {
    if (!cCourseId && courses[0]?.id) {
      setCCourseId(courses[0].id);
    }
  }, [courses, cCourseId]);

  useEffect(() => {
    if (initialEditItem) {
      openEditContent(initialEditItem);
      setSection('content');
      onClearInitialEdit();
    }
  }, [initialEditItem, onClearInitialEdit]);

  useEffect(() => {
    if (section === 'users' && !usersLoaded) {
      setLoadingUsers(true);
      listRegisteredUsers()
        .then((rows) => {
          setUsersList(rows);
          setUsersLoaded(true);
        })
        .catch(() => {
          setFormError('Could not load registered users right now.');
        })
        .finally(() => setLoadingUsers(false));
    }
  }, [section, usersLoaded]);

  function resetContentForm() {
    setEditingContentId(undefined);
    setCCourseId(courses[0]?.id ?? '');
    setCTitle('');
    setCSummary('');
    setCType('video');
    setCUrl('');
    setCBody('');
    setCDuration('30');
    setCScheduledAt('');
    setCCoverKey('live');
    setCInstructor(adminUser.displayName || 'Admin');
    setCQuiz([emptyQuestion()]);
    setCPublished(true);
    setFormError(null);
  }

  function openEditContent(item: ContentItem) {
    setEditingContentId(item.id);
    setCCourseId(item.courseId);
    setCTitle(item.title);
    setCSummary(item.summary);
    setCType(item.type);
    setCUrl(item.resourceUrl);
    setCBody(item.body);
    setCDuration(String(item.durationMinutes || 0));
    setCScheduledAt(item.scheduledAt || '');
    setCCoverKey(item.coverKey);
    setCInstructor(item.instructor);
    setCQuiz(item.quizQuestions.length > 0 ? item.quizQuestions : [emptyQuestion()]);
    setCPublished(item.published);
    setFormError(null);
    setShowContentForm(true);
  }

  function resetCourseForm() {
    setEditingCourseId(undefined);
    setKTitle('');
    setKDesc('');
    setKInstructor(adminUser.displayName || 'Admin');
    setKCoverKey('science');
    setKPublished(true);
    setFormError(null);
  }

  function openEditCourse(course: Course) {
    setEditingCourseId(course.id);
    setKTitle(course.title);
    setKDesc(course.description);
    setKInstructor(course.instructor);
    setKCoverKey(course.coverKey);
    setKPublished(course.published);
    setFormError(null);
    setShowCourseForm(true);
  }

  function resetNoticeForm() {
    setEditingNoticeId(undefined);
    setNTitle('');
    setNMessage('');
    setNPriority('normal');
    setNPinned(false);
    setNPublished(true);
    setFormError(null);
  }

  function openEditNotice(notice: Announcement) {
    setEditingNoticeId(notice.id);
    setNTitle(notice.title);
    setNMessage(notice.message);
    setNPriority(notice.priority);
    setNPinned(notice.pinned);
    setNPublished(notice.published);
    setFormError(null);
    setShowNoticeForm(true);
  }

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedQuiz =
      cType === 'quiz'
        ? cQuiz.map((q) => ({
            ...q,
            options: q.options.filter((opt) => opt.trim().length > 0),
          }))
        : [];
    const durationNum = Number(cDuration);
    const err = validateContentInput({
      courseId: cCourseId,
      title: cTitle,
      summary: cSummary,
      type: cType,
      resourceUrl: cUrl,
      body: cBody,
      durationMinutes: durationNum,
      instructor: cInstructor,
      quizQuestions: cleanedQuiz,
    });
    if (err) {
      setFormError(err);
      return;
    }

    setBusy(true);
    setFormError(null);
    try {
      await saveContentItem(adminUser.uid, {
        id: editingContentId,
        courseId: cCourseId,
        title: cTitle,
        summary: cSummary,
        type: cType,
        resourceUrl: cUrl,
        body: cBody,
        durationMinutes: durationNum,
        scheduledAt: cScheduledAt,
        coverKey: cCoverKey,
        instructor: cInstructor,
        quizQuestions: cleanedQuiz,
        published: cPublished,
      });
      onNotify(editingContentId ? 'Content updated.' : 'New content uploaded.');
      resetContentForm();
      setShowContentForm(false);
    } catch {
      setFormError('Could not save content. Please verify all fields and try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCourseInput({
      title: kTitle,
      description: kDesc,
      instructor: kInstructor,
    });
    if (err) {
      setFormError(err);
      return;
    }

    setBusy(true);
    setFormError(null);
    try {
      await saveCourse(adminUser.uid, {
        id: editingCourseId,
        title: kTitle,
        description: kDesc,
        instructor: kInstructor,
        coverKey: kCoverKey,
        published: kPublished,
      });
      onNotify(editingCourseId ? 'Course updated.' : 'Course created.');
      resetCourseForm();
      setShowCourseForm(false);
    } catch {
      setFormError('Could not save course. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateAnnouncementInput({ title: nTitle, message: nMessage });
    if (err) {
      setFormError(err);
      return;
    }

    setBusy(true);
    setFormError(null);
    try {
      await saveAnnouncement(adminUser.uid, {
        id: editingNoticeId,
        title: nTitle,
        message: nMessage,
        priority: nPriority,
        pinned: nPinned,
        published: nPublished,
      });
      onNotify(editingNoticeId ? 'Notice updated.' : 'Notice published.');
      resetNoticeForm();
      setShowNoticeForm(false);
    } catch {
      setFormError('Could not save notice. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedStarter = async () => {
    setBusy(true);
    setFormError(null);
    try {
      await seedStarterContent(adminUser.uid, adminUser.displayName);
      onNotify('Starter courses and classes loaded.');
    } catch {
      setFormError('Could not load starter content right now.');
    } finally {
      setBusy(false);
    }
  };

  const courseNameById = new Map(courses.map((c) => [c.id, c.title]));
  const publishedCount = contents.filter((c) => c.published).length;
  const detectedYt = cType === 'video' && cUrl ? extractYouTubeVideoId(cUrl) : null;
  const detectedPdf = cType === 'pdf' && cUrl ? getGoogleDrivePreviewUrl(cUrl) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            Admin Studio
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Upload classes, notes, quizzes, and notices. Only your admin account can edit this hub.
          </p>
        </div>

        {courses.length === 0 && contents.length === 0 && (
          <button
            type="button"
            onClick={() => void handleSeedStarter()}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>Load Starter Courses</span>
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
          <p className="text-xs text-[#64748B]">Total Content</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {contents.length}
          </p>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
          <p className="text-xs text-[#64748B]">Published</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1D4ED8] tabular-nums">
            {publishedCount}
          </p>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
          <p className="text-xs text-[#64748B]">Courses</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {courses.length}
          </p>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
          <p className="text-xs text-[#64748B]">Notices</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {announcements.length}
          </p>
        </div>
      </div>

      {/* Segmented Section Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#E5E7EB]/60 rounded-xl overflow-x-auto no-scrollbar">
        {([
          { id: 'content', label: 'Content' },
          { id: 'courses', label: 'Courses' },
          { id: 'notices', label: 'Notices' },
          { id: 'users', label: 'Users' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSection(tab.id);
              setFormError(null);
            }}
            className={`px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              section === tab.id
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {formError && (
        <p
          role="alert"
          className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-4 py-3"
        >
          {formError}
        </p>
      )}

      {/* ---------------- CONTENT MANAGER ---------------- */}
      {section === 'content' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Classes &amp; Uploads
            </h2>
            <button
              type="button"
              onClick={() => {
                if (courses.length === 0) {
                  setSection('courses');
                  setShowCourseForm(true);
                  setFormError('Create at least one course or batch before uploading classes.');
                  return;
                }
                if (showContentForm) {
                  resetContentForm();
                  setShowContentForm(false);
                } else {
                  resetContentForm();
                  setShowContentForm(true);
                }
              }}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showContentForm ? 'Close Form' : 'Upload Content'}</span>
            </button>
          </div>

          {showContentForm && (
            <form
              onSubmit={(e) => void handleSaveContent(e)}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4"
            >
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                {editingContentId ? 'Edit Content' : 'Upload New Content'}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#334155]">Content Type</span>
                  <select
                    value={cType}
                    onChange={(e) => setCType(e.target.value as ContentType)}
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {CONTENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {CONTENT_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#334155]">Course / Batch</span>
                  <select
                    value={cCourseId}
                    onChange={(e) => setCCourseId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#334155]">Title</span>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="e.g., Chapter 3 Live Doubt Session"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#334155]">Short Summary</span>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={cSummary}
                  onChange={(e) => setCSummary(e.target.value)}
                  placeholder="One or two lines explaining what students will learn"
                  className="w-full p-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="block space-y-1.5 md:col-span-1">
                  <span className="text-xs font-semibold text-[#334155]">Instructor</span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={cInstructor}
                    onChange={(e) => setCInstructor(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#334155]">Duration (minutes)</span>
                  <input
                    type="number"
                    min={0}
                    max={1440}
                    value={cDuration}
                    onChange={(e) => setCDuration(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#334155]">Cover Artwork</span>
                  <select
                    value={cCoverKey}
                    onChange={(e) => setCCoverKey(e.target.value as CoverKey)}
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {COVER_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {COVER_ASSETS[key].label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {cType === 'live' && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#334155]">Scheduled Date &amp; Time</span>
                  <input
                    type="datetime-local"
                    value={cScheduledAt}
                    onChange={(e) => setCScheduledAt(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                  />
                </label>
              )}

              {cType !== 'article' && cType !== 'quiz' && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#334155]">
                    {cType === 'live'
                      ? 'Meet / Zoom / YouTube Live Link'
                      : cType === 'video'
                        ? 'YouTube or Direct MP4 Video Link'
                        : cType === 'pdf'
                          ? 'Google Drive PDF or Direct PDF Link'
                          : cType === 'audio'
                            ? 'Direct Audio / MP3 Link'
                            : 'Image / Infographic URL'}
                  </span>
                  <input
                    type="url"
                    maxLength={1000}
                    value={cUrl}
                    onChange={(e) => setCUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                  />
                  {detectedYt && (
                    <span className="block text-xs text-[#047857]">
                      YouTube video detected — embeds automatically inside the app.
                    </span>
                  )}
                  {detectedPdf && (
                    <span className="block text-xs text-[#047857]">
                      PDF preview detected — renders inside the lesson viewer.
                    </span>
                  )}
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#334155]">
                  {cType === 'article' ? 'Full Article / Lesson Content' : 'Extra Class Notes (Optional)'}
                </span>
                <textarea
                  rows={cType === 'article' ? 7 : 3}
                  maxLength={20000}
                  value={cBody}
                  onChange={(e) => setCBody(e.target.value)}
                  placeholder={
                    cType === 'article'
                      ? 'Write your complete lesson, formulas, steps, or reading guide...'
                      : 'Add instructions, homework, or key bullet points for students...'
                  }
                  className="w-full p-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              {cType === 'quiz' && (
                <div className="border-t border-[#E5E7EB] pt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-sm font-bold text-[#0F172A]">
                      Quiz Questions ({cQuiz.length} / 10)
                    </h4>
                    <button
                      type="button"
                      disabled={cQuiz.length >= 10}
                      onClick={() => setCQuiz((prev) => [...prev, emptyQuestion()])}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add question</span>
                    </button>
                  </div>

                  {cQuiz.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#475569]">
                          Question {qIdx + 1}
                        </span>
                        {cQuiz.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setCQuiz((prev) => prev.filter((_, idx) => idx !== qIdx))
                            }
                            className="text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        maxLength={300}
                        value={q.question}
                        onChange={(e) =>
                          setCQuiz((prev) =>
                            prev.map((item, idx) =>
                              idx === qIdx ? { ...item, question: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Enter question text"
                        className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={q.correctIndex === oIdx}
                              onChange={() =>
                                setCQuiz((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIdx ? { ...item, correctIndex: oIdx } : item,
                                  ),
                                )
                              }
                              aria-label={`Mark option ${oIdx + 1} as correct`}
                            />
                            <input
                              type="text"
                              maxLength={140}
                              value={opt}
                              onChange={(e) =>
                                setCQuiz((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIdx
                                      ? {
                                          ...item,
                                          options: item.options.map((o, i) =>
                                            i === oIdx ? e.target.value : o,
                                          ),
                                        }
                                      : item,
                                  ),
                                )
                              }
                              placeholder={`Option ${oIdx + 1}`}
                              className="flex-1 h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm"
                            />
                          </div>
                        ))}
                      </div>

                      <input
                        type="text"
                        maxLength={300}
                        value={q.explanation ?? ''}
                        onChange={(e) =>
                          setCQuiz((prev) =>
                            prev.map((item, idx) =>
                              idx === qIdx ? { ...item, explanation: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Explanation shown after submission (optional)"
                        className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cPublished}
                    onChange={(e) => setCPublished(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                  <span>Publish immediately for students</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetContentForm();
                      setShowContentForm(false);
                    }}
                    className="h-11 px-4 rounded-xl border border-[#CBD5E1] text-sm font-medium text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-11 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    <span>{editingContentId ? 'Save Changes' : 'Upload Content'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {contents.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center">
              <p className="text-sm text-[#475569]">
                No classes uploaded yet. Click Upload Content or load starter courses above.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl divide-y divide-[#F1F5F9]">
              {contents.map((item) => {
                const delKey = `content:${item.id}`;
                return (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#64748B]">
                        <span className="font-semibold text-[#1D4ED8]">
                          {CONTENT_TYPE_LABELS[item.type]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{courseNameById.get(item.courseId) ?? 'Course'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDuration(item.durationMinutes)}</span>
                        <span aria-hidden="true">·</span>
                        <span className={item.published ? 'text-[#047857]' : 'text-[#B45309]'}>
                          {item.published ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <p className="mt-1 font-display text-sm font-bold text-[#0F172A] truncate">
                        {item.title}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await saveContentItem(adminUser.uid, {
                              ...item,
                              published: !item.published,
                            });
                            onNotify(item.published ? 'Moved to draft.' : 'Published to students.');
                          } catch {
                            setFormError('Could not update visibility.');
                          }
                        }}
                        aria-label={item.published ? `Unpublish ${item.title}` : `Publish ${item.title}`}
                        className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        {item.published ? (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditContent(item)}
                        aria-label={`Edit ${item.title}`}
                        className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>

                      {confirmDeleteKey === delKey ? (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await removeContentItem(item.id);
                              setConfirmDeleteKey(null);
                              onNotify('Content deleted.');
                            } catch {
                              setFormError('Could not delete content.');
                            }
                          }}
                          className="h-9 px-3 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          aria-label={`Delete ${item.title}`}
                          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------------- COURSES MANAGER ---------------- */}
      {section === 'courses' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Courses &amp; Batches
            </h2>
            <button
              type="button"
              onClick={() => {
                resetCourseForm();
                setShowCourseForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showCourseForm ? 'Close Form' : 'New Course'}</span>
            </button>
          </div>

          {showCourseForm && (
            <form
              onSubmit={(e) => void handleSaveCourse(e)}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4"
            >
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                {editingCourseId ? 'Edit Course' : 'Create Course / Batch'}
              </h3>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#334155]">Course Title</span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={kTitle}
                  onChange={(e) => setKTitle(e.target.value)}
                  placeholder="e.g., Physics Class 12"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#334155]">Description</span>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={kDesc}
                  onChange={(e) => setKDesc(e.target.value)}
                  placeholder="Short summary of subjects covered"
                  className="w-full p-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#334155]">Instructor</span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={kInstructor}
                    onChange={(e) => setKInstructor(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#334155]">Cover Artwork</span>
                  <select
                    value={kCoverKey}
                    onChange={(e) => setKCoverKey(e.target.value as CoverKey)}
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm"
                  >
                    {COVER_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {COVER_ASSETS[key].label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kPublished}
                    onChange={(e) => setKPublished(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                  <span>Visible to students</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetCourseForm();
                      setShowCourseForm(false);
                    }}
                    className="h-11 px-4 rounded-xl border border-[#CBD5E1] text-sm font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-11 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
                  >
                    {editingCourseId ? 'Save Changes' : 'Create Course'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {courses.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center">
              <p className="text-sm text-[#475569]">No courses yet. Create your first batch to organize content.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.map((course) => {
                const delKey = `course:${course.id}`;
                const count = contents.filter((c) => c.courseId === course.id).length;
                return (
                  <div
                    key={course.id}
                    className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#64748B] tabular-nums">
                        {course.published ? 'Published' : 'Draft'} · {count} items · {course.instructor}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                        {course.title}
                      </h3>
                      {course.description && (
                        <p className="mt-1 text-sm text-[#475569] line-clamp-2">
                          {course.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditCourse(course)}
                        aria-label={`Edit ${course.title}`}
                        className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      {confirmDeleteKey === delKey ? (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await removeCourse(course.id);
                              setConfirmDeleteKey(null);
                              onNotify('Course deleted.');
                            } catch {
                              setFormError('Could not delete course.');
                            }
                          }}
                          className="h-9 px-3 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          aria-label={`Delete ${course.title}`}
                          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------------- NOTICES MANAGER ---------------- */}
      {section === 'notices' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Notice Board
            </h2>
            <button
              type="button"
              onClick={() => {
                resetNoticeForm();
                setShowNoticeForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showNoticeForm ? 'Close Form' : 'Post Notice'}</span>
            </button>
          </div>

          {showNoticeForm && (
            <form
              onSubmit={(e) => void handleSaveNotice(e)}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4"
            >
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#334155]">Notice Title</span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={nTitle}
                  onChange={(e) => setNTitle(e.target.value)}
                  placeholder="e.g., Sunday Mock Test Timing Update"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#334155]">Message</span>
                <textarea
                  rows={3}
                  required
                  maxLength={2000}
                  value={nMessage}
                  onChange={(e) => setNMessage(e.target.value)}
                  placeholder="Write clear instructions for students..."
                  className="w-full p-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              <div className="flex flex-wrap items-center gap-6">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#334155]">Priority</span>
                  <select
                    value={nPriority}
                    onChange={(e) => setNPriority(e.target.value as AnnouncementPriority)}
                    className="h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm"
                  >
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-[#334155] pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nPinned}
                    onChange={(e) => setNPinned(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                  <span>Pin to top</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-[#334155] pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nPublished}
                    onChange={(e) => setNPublished(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                  <span>Published</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetNoticeForm();
                    setShowNoticeForm(false);
                  }}
                  className="h-11 px-4 rounded-xl border border-[#CBD5E1] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-11 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
                >
                  {editingNoticeId ? 'Save Notice' : 'Publish Notice'}
                </button>
              </div>
            </form>
          )}

          {announcements.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center">
              <p className="text-sm text-[#475569]">No announcements posted yet.</p>
            </div>
          ) : (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl divide-y divide-[#F1F5F9]">
              {announcements.map((item) => {
                const delKey = `notice:${item.id}`;
                return (
                  <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#64748B]">
                        {item.priority === 'important' ? 'Important' : 'Notice'}
                        {item.pinned ? ' · Pinned' : ''}
                        {' · '}
                        {item.published ? 'Published' : 'Draft'}
                      </p>
                      <h3 className="mt-1 font-display text-sm font-bold text-[#0F172A]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#475569]">{item.message}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditNotice(item)}
                        aria-label={`Edit ${item.title}`}
                        className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      {confirmDeleteKey === delKey ? (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await removeAnnouncement(item.id);
                              setConfirmDeleteKey(null);
                              onNotify('Notice deleted.');
                            } catch {
                              setFormError('Could not delete notice.');
                            }
                          }}
                          className="h-9 px-3 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          aria-label={`Delete ${item.title}`}
                          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------------- USERS DIRECTORY ---------------- */}
      {section === 'users' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Registered Accounts
            </h2>
            <button
              type="button"
              onClick={() => setUsersLoaded(false)}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Refresh list
            </button>
          </div>

          {loadingUsers ? (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center text-sm text-[#64748B]">
              Loading registered users...
            </div>
          ) : usersList.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center text-sm text-[#475569]">
              <Users className="w-6 h-6 mx-auto mb-2 text-[#94A3B8]" aria-hidden="true" />
              <p>No students have logged in yet.</p>
            </div>
          ) : (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl divide-y divide-[#F1F5F9]">
              {usersList.map((u) => (
                <div key={u.uid} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#0F172A] truncate">
                      {u.displayName}
                    </p>
                    <p className="text-xs text-[#64748B] truncate">{u.email}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      u.role === 'admin' ? 'text-[#1D4ED8]' : 'text-[#475569]'
                    }`}
                  >
                    {u.role === 'admin' ? 'Admin' : 'Student'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
