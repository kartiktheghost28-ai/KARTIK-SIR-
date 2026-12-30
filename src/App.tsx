import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Bookmark,
  CheckCircle2,
  Loader2,
  LogOut,
  Pin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  saveUserProgress,
  subscribeAnnouncements,
  subscribeContents,
  subscribeCourses,
  subscribeUserProgress,
  syncUserOnSignIn,
} from './services/firestoreService';
import type {
  Announcement,
  AppTab,
  ContentItem,
  ContentType,
  Course,
  UserProfile,
  UserProgress,
} from './types';
import {
  calculateCompletionPercent,
  CONTENT_TYPE_LABELS,
  CONTENT_TYPES,
  filterContents,
  isBootstrappedAdminEmail,
} from './utils/contentHelpers';
import { AdminStudio } from './components/AdminStudio';
import { AppShell } from './components/AppShell';
import { ContentCard } from './components/ContentCard';
import { ContentViewerModal } from './components/ContentViewerModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SignInScreen } from './components/SignInScreen';

function LearningApp() {
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [courses, setCourses] = useState<Course[]>([]);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, UserProgress>>({});
  const [dataError, setDataError] = useState<string | null>(null);

  // Library filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<ContentType | 'all'>('all');
  const [selectedCourseId, setSelectedCourseId] = useState<string | 'all'>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  // Modal & toast state
  const [activeItem, setActiveItem] = useState<ContentItem | null>(null);
  const [editItemFromViewer, setEditItemFromViewer] = useState<ContentItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUserProfile(null);
        setCourses([]);
        setContents([]);
        setAnnouncements([]);
        setProgressMap({});
        setAuthReady(true);
        return;
      }

      try {
        const profile = await syncUserOnSignIn(fbUser);
        setUserProfile(profile);
        setAuthError(null);
      } catch (err) {
        console.error('Failed to sync profile:', err);
        const fallbackAdmin = isBootstrappedAdminEmail(fbUser.email, fbUser.emailVerified);
        setUserProfile({
          uid: fbUser.uid,
          email: fbUser.email ?? '',
          displayName: fbUser.displayName ?? 'User',
          ...(fbUser.photoURL ? { photoURL: fbUser.photoURL } : {}),
          role: fallbackAdmin ? 'admin' : 'student',
        });
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const isAdmin = Boolean(
    userProfile &&
      (userProfile.role === 'admin' ||
        isBootstrappedAdminEmail(auth.currentUser?.email, auth.currentUser?.emailVerified)),
  );
  const uid = userProfile?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;
    setDataError(null);

    const unsubCourses = subscribeCourses(
      isAdmin,
      setCourses,
      () => setDataError('Unable to sync courses. Please refresh.'),
    );
    const unsubContents = subscribeContents(
      isAdmin,
      setContents,
      () => setDataError('Unable to sync classes and content. Please refresh.'),
    );
    const unsubNotices = subscribeAnnouncements(
      isAdmin,
      setAnnouncements,
      () => setDataError('Unable to sync notices. Please refresh.'),
    );
    const unsubProgress = subscribeUserProgress(
      uid,
      setProgressMap,
      () => setDataError('Unable to sync your progress.'),
    );

    return () => {
      unsubCourses();
      unsubContents();
      unsubNotices();
      unsubProgress();
    };
  }, [authReady, uid, isAdmin]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in was cancelled. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up was blocked by your browser. Please allow pop-ups to sign in.');
      } else {
        setAuthError('Google sign-in failed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('home');
    setActiveItem(null);
  };

  const handleToggleBookmark = async (item: ContentItem) => {
    if (!uid) return;
    const existing = progressMap[item.id];
    const nextBookmarked = !existing?.bookmarked;
    try {
      await saveUserProgress(
        uid,
        item.id,
        {
          completed: existing?.completed ?? false,
          bookmarked: nextBookmarked,
          quizScore: existing?.quizScore ?? -1,
        },
        Boolean(existing),
      );
      showToast(nextBookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.');
    } catch {
      showToast('Could not update bookmark.');
    }
  };

  const handleToggleComplete = async (item: ContentItem) => {
    if (!uid) return;
    const existing = progressMap[item.id];
    const nextCompleted = !existing?.completed;
    try {
      await saveUserProgress(
        uid,
        item.id,
        {
          completed: nextCompleted,
          bookmarked: existing?.bookmarked ?? false,
          quizScore: existing?.quizScore ?? -1,
        },
        Boolean(existing),
      );
      showToast(nextCompleted ? 'Marked as completed.' : 'Marked as incomplete.');
    } catch {
      showToast('Could not update progress.');
    }
  };

  const handleSaveQuizScore = async (item: ContentItem, percent: number) => {
    if (!uid) return;
    const existing = progressMap[item.id];
    const best = Math.max(existing?.quizScore ?? -1, percent);
    try {
      await saveUserProgress(
        uid,
        item.id,
        {
          completed: true,
          bookmarked: existing?.bookmarked ?? false,
          quizScore: best,
        },
        Boolean(existing),
      );
    } catch {
      showToast('Could not save quiz score.');
    }
  };

  const courseNameById = useMemo(
    () => new Map(courses.map((c) => [c.id, c.title])),
    [courses],
  );

  const visibleContents = useMemo(
    () => (isAdmin ? contents : contents.filter((c) => c.published)),
    [contents, isAdmin],
  );

  const bookmarkedIds = useMemo(() => {
    const s = new Set<string>();
    Object.values(progressMap).forEach((p) => {
      if (p.bookmarked) s.add(p.contentId);
    });
    return s;
  }, [progressMap]);

  const completedCount = useMemo(
    () => visibleContents.filter((c) => progressMap[c.id]?.completed).length,
    [visibleContents, progressMap],
  );

  const completionPercent = calculateCompletionPercent(
    completedCount,
    visibleContents.length,
  );

  const filteredLibrary = useMemo(
    () =>
      filterContents(contents, {
        type: selectedType,
        courseId: selectedCourseId,
        query: searchQuery,
        includeDrafts: isAdmin,
        bookmarkedIds,
        onlyBookmarked,
      }),
    [contents, selectedType, selectedCourseId, searchQuery, isAdmin, bookmarkedIds, onlyBookmarked],
  );

  const liveClasses = useMemo(
    () => visibleContents.filter((c) => c.type === 'live'),
    [visibleContents],
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-[#475569]">
          <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          <span>Loading KARTIK SIR...</span>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <>
        <OfflineIndicator />
        <SignInScreen
          onSignIn={() => void handleSignIn()}
          signingIn={signingIn}
          error={authError}
        />
      </>
    );
  }

  return (
    <>
      <OfflineIndicator />
      <AppShell
        user={userProfile}
        isAdmin={isAdmin}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        noticeCount={announcements.length}
      >
        {dataError && (
          <div
            role="alert"
            className="mb-5 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-4 py-3"
          >
            {dataError}
          </div>
        )}

        {/* ================= HOME TAB ================= */}
        {activeTab === 'home' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#1D4ED8]">
                  {isAdmin ? 'Admin workspace' : 'Student dashboard'}
                </p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                  Welcome back, {userProfile.displayName.split(' ')[0]}
                </h1>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className="inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Admin Studio
                </button>
              )}
            </div>

            {/* Progress Summary Strip */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
                <p className="text-xs text-[#64748B]">Lessons</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                  {visibleContents.length}
                </p>
              </div>
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
                <p className="text-xs text-[#64748B]">Completed</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#047857] tabular-nums">
                  {completionPercent}%
                </p>
              </div>
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
                <p className="text-xs text-[#64748B]">Saved</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1D4ED8] tabular-nums">
                  {bookmarkedIds.size}
                </p>
              </div>
            </div>

            {/* Upcoming / Latest Live Classes */}
            {liveClasses.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    Live Classes
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedType('live');
                      setActiveTab('library');
                    }}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {liveClasses.slice(0, 3).map((item) => (
                    <ContentCard
                      key={item.id}
                      item={item}
                      courseTitle={courseNameById.get(item.courseId) ?? 'Course'}
                      progress={progressMap[item.id]}
                      isAdmin={isAdmin}
                      onOpen={setActiveItem}
                      onToggleBookmark={(it) => void handleToggleBookmark(it)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Courses / Batches */}
            {courses.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Courses &amp; Batches
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {courses.map((course) => {
                    const count = visibleContents.filter((c) => c.courseId === course.id).length;
                    return (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => {
                          setSelectedCourseId(course.id);
                          setSelectedType('all');
                          setOnlyBookmarked(false);
                          setActiveTab('library');
                        }}
                        className="text-left bg-white border border-[#E5E7EB] rounded-2xl p-5 hover:border-[#1D4ED8]/50 transition-colors cursor-pointer"
                      >
                        <p className="text-xs text-[#64748B] tabular-nums">
                          {count} lessons · {course.instructor}
                        </p>
                        <h3 className="mt-1.5 font-display text-base font-bold text-[#0F172A]">
                          {course.title}
                        </h3>
                        {course.description && (
                          <p className="mt-1 text-sm text-[#475569] line-clamp-2">
                            {course.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Latest Uploads */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Latest Uploads
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedType('all');
                    setSelectedCourseId('all');
                    setOnlyBookmarked(false);
                    setActiveTab('library');
                  }}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Browse library
                </button>
              </div>

              {visibleContents.length === 0 ? (
                <div className="bg-white border border-[#E5E7EB] rounded-2xl p-10 text-center">
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    No classes uploaded yet
                  </h3>
                  <p className="mt-1.5 text-sm text-[#475569] max-w-md mx-auto">
                    {isAdmin
                      ? 'Open Admin Studio to create your first course and upload online classes, videos, notes, or quizzes.'
                      : 'Your admin has not published any lessons yet. Check back soon or review notices.'}
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('admin')}
                      className="mt-5 h-11 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
                    >
                      Go to Admin Studio
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {visibleContents.slice(0, 6).map((item) => (
                    <ContentCard
                      key={item.id}
                      item={item}
                      courseTitle={courseNameById.get(item.courseId) ?? 'Course'}
                      progress={progressMap[item.id]}
                      isAdmin={isAdmin}
                      onOpen={setActiveItem}
                      onToggleBookmark={(it) => void handleToggleBookmark(it)}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= LIBRARY TAB ================= */}
        {activeTab === 'library' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                Content Library
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                Search and filter across live classes, video lectures, PDFs, audio, articles, images, and quizzes.
              </p>
            </div>

            {/* Search & Course Filter */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search lessons, topics, or instructor..."
                  aria-label="Search library"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                aria-label="Filter by course"
                className="h-11 px-3.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">All courses</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyBookmarked((v) => !v)}
                aria-pressed={onlyBookmarked}
                className={`inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  onlyBookmarked
                    ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8]'
                    : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9]'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={onlyBookmarked ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span>Saved</span>
              </button>
            </div>

            {/* Interactive Type Segmented Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedType('all')}
                className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedType === 'all'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-[#E5E7EB] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                All
              </button>
              {CONTENT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedType(t)}
                  className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedType === t
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-white border border-[#E5E7EB] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {CONTENT_TYPE_LABELS[t]}
                </button>
              ))}
            </div>

            {filteredLibrary.length === 0 ? (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-10 text-center">
                <p className="text-sm font-medium text-[#0F172A]">No matching lessons found</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Try clearing your search or switching filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedType('all');
                    setSelectedCourseId('all');
                    setOnlyBookmarked(false);
                  }}
                  className="mt-4 h-10 px-4 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredLibrary.map((item) => (
                  <ContentCard
                    key={item.id}
                    item={item}
                    courseTitle={courseNameById.get(item.courseId) ?? 'Course'}
                    progress={progressMap[item.id]}
                    isAdmin={isAdmin}
                    onOpen={setActiveItem}
                    onToggleBookmark={(it) => void handleToggleBookmark(it)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= NOTICES TAB ================= */}
        {activeTab === 'notices' && (
          <div className="space-y-6 max-w-3xl">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                Notice Board
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                Official schedule updates, exam reminders, and announcements from the admin.
              </p>
            </div>

            {announcements.length === 0 ? (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-10 text-center text-sm text-[#475569]">
                No announcements posted yet.
              </div>
            ) : (
              <div className="space-y-4">
                {announcements.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white border border-[#E5E7EB] rounded-2xl p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8]">
                          <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pinned</span>
                        </span>
                      )}
                      {item.pinned && <span aria-hidden="true">·</span>}
                      <span className={item.priority === 'important' ? 'font-semibold text-[#B45309]' : ''}>
                        {item.priority === 'important' ? 'Important update' : 'Announcement'}
                      </span>
                      {isAdmin && !item.published && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#B45309] font-medium">Draft</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                      {item.message}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= ADMIN TAB ================= */}
        {activeTab === 'admin' && isAdmin && (
          <AdminStudio
            adminUser={userProfile}
            courses={courses}
            contents={contents}
            announcements={announcements}
            initialEditItem={editItemFromViewer}
            onClearInitialEdit={() => setEditItemFromViewer(null)}
            onNotify={showToast}
          />
        )}

        {/* ================= PROFILE TAB ================= */}
        {activeTab === 'profile' && (
          <div className="space-y-6 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Profile &amp; App
            </h1>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {userProfile.photoURL ? (
                  <img
                    src={userProfile.photoURL}
                    alt={userProfile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-[#E5E7EB] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center font-display text-xl font-bold shrink-0">
                    {userProfile.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold text-[#0F172A] truncate">
                    {userProfile.displayName}
                  </p>
                  <p className="text-sm text-[#64748B] truncate">{userProfile.email}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
                    {isAdmin && <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{isAdmin ? 'Admin' : 'Student'}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border border-[#CBD5E1] text-sm font-semibold text-[#0F172A] hover:bg-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <CheckCircle2 className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  <span>Completed</span>
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                  {completedCount} / {visibleContents.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOnlyBookmarked(true);
                  setSelectedType('all');
                  setActiveTab('library');
                }}
                className="text-left bg-white border border-[#E5E7EB] rounded-2xl p-5 hover:border-[#1D4ED8]/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <Bookmark className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                  <span>Saved Lessons</span>
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                  {bookmarkedIds.size}
                </p>
              </button>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Install KARTIK SIR on Your Phone
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Install this web app onto your Android or iPhone home screen so it opens fullscreen just like an APK without taking up storage space.
              </p>
              <PWAInstallButton variant="primary" label="Install App Now" />
            </div>
          </div>
        )}
      </AppShell>

      <ContentViewerModal
        item={activeItem}
        courseTitle={activeItem ? (courseNameById.get(activeItem.courseId) ?? 'Course') : ''}
        progress={activeItem ? progressMap[activeItem.id] : undefined}
        isAdmin={isAdmin}
        onClose={() => setActiveItem(null)}
        onToggleBookmark={(it) => void handleToggleBookmark(it)}
        onToggleComplete={(it) => void handleToggleComplete(it)}
        onSaveQuizScore={(it, pct) => void handleSaveQuizScore(it, pct)}
        onEdit={(it) => {
          setActiveItem(null);
          setEditItemFromViewer(it);
          setActiveTab('admin');
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LearningApp />
    </ErrorBoundary>
  );
}
