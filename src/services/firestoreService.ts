import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  Announcement,
  AnnouncementPriority,
  ContentItem,
  ContentType,
  Course,
  CoverKey,
  QuizQuestion,
  UserProfile,
  UserProgress,
} from '../types';
import { isBootstrappedAdminEmail, makeSafeDocId } from '../utils/contentHelpers';

export async function syncUserOnSignIn(user: User): Promise<UserProfile> {
  const isAdminUser = isBootstrappedAdminEmail(user.email, user.emailVerified);
  const email = (user.email ?? '').trim();
  const displayName = (user.displayName ?? (email.split('@')[0] || 'Student')).trim().slice(0, 100);
  const photoURL = (user.photoURL ?? '').trim().slice(0, 500);

  if (isAdminUser) {
    const adminRef = doc(db, 'admins', user.uid);
    try {
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          email,
          grantedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${user.uid}`);
    }
  }

  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const payload = {
        uid: user.uid,
        email,
        displayName,
        ...(photoURL ? { photoURL } : {}),
        role: isAdminUser ? 'admin' : 'student',
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      };
      await setDoc(userRef, payload);
      return {
        uid: user.uid,
        email,
        displayName,
        ...(photoURL ? { photoURL } : {}),
        role: isAdminUser ? 'admin' : 'student',
      };
    }

    const existing = snap.data() as UserProfile;
    const updatePayload: Record<string, unknown> = {
      displayName,
      lastLoginAt: serverTimestamp(),
    };
    if (photoURL) {
      updatePayload.photoURL = photoURL;
    }
    await updateDoc(userRef, updatePayload);

    return {
      ...existing,
      displayName,
      ...(photoURL ? { photoURL } : {}),
      role: isAdminUser ? 'admin' : existing.role,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export function subscribeCourses(
  isAdmin: boolean,
  onData: (courses: Course[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'courses';
  const q = isAdmin
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where('published', '==', true), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as Course);
      rows.sort((a, b) => a.title.localeCompare(b.title));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeContents(
  isAdmin: boolean,
  onData: (contents: ContentItem[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'contents';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('published', '==', true), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as ContentItem);
      rows.sort((a, b) => {
        const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return bSec - aSec;
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeAnnouncements(
  isAdmin: boolean,
  onData: (items: Announcement[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'announcements';
  const q = isAdmin
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where('published', '==', true), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as Announcement);
      rows.sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return bSec - aSec;
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeUserProgress(
  uid: string,
  onData: (map: Record<string, UserProgress>) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/progress`;
  const q = query(collection(db, path), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const result: Record<string, UserProgress> = {};
      snapshot.docs.forEach((d) => {
        result[d.id] = d.data() as UserProgress;
      });
      onData(result);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function listRegisteredUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCourse(
  uid: string,
  input: {
    id?: string;
    title: string;
    description: string;
    instructor: string;
    coverKey: CoverKey;
    published: boolean;
  },
): Promise<void> {
  const isEdit = Boolean(input.id);
  const id = input.id || makeSafeDocId('course');
  const ref = doc(db, 'courses', id);
  try {
    if (isEdit) {
      await updateDoc(ref, {
        title: input.title.trim().slice(0, 100),
        description: input.description.trim().slice(0, 400),
        instructor: input.instructor.trim().slice(0, 80),
        coverKey: input.coverKey,
        published: input.published,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        title: input.title.trim().slice(0, 100),
        description: input.description.trim().slice(0, 400),
        instructor: input.instructor.trim().slice(0, 80),
        coverKey: input.coverKey,
        published: input.published,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, `courses/${id}`);
  }
}

export async function removeCourse(courseId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `courses/${courseId}`);
  }
}

export async function saveContentItem(
  uid: string,
  input: {
    id?: string;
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
  },
): Promise<void> {
  const isEdit = Boolean(input.id);
  const id = input.id || makeSafeDocId('cls');
  const ref = doc(db, 'contents', id);
  const cleanQuiz = input.quizQuestions.slice(0, 10).map((q) => ({
    question: q.question.trim().slice(0, 300),
    options: q.options.slice(0, 6).map((o) => o.trim().slice(0, 140)),
    correctIndex: q.correctIndex,
    ...(q.explanation?.trim() ? { explanation: q.explanation.trim().slice(0, 300) } : {}),
  }));

  try {
    if (isEdit) {
      await updateDoc(ref, {
        courseId: input.courseId,
        title: input.title.trim().slice(0, 140),
        summary: input.summary.trim().slice(0, 600),
        type: input.type,
        resourceUrl: input.resourceUrl.trim().slice(0, 1000),
        body: input.body.slice(0, 20000),
        durationMinutes: Math.max(0, Math.min(1440, Math.round(input.durationMinutes || 0))),
        scheduledAt: input.scheduledAt.trim().slice(0, 40),
        coverKey: input.coverKey,
        instructor: input.instructor.trim().slice(0, 80),
        quizQuestions: cleanQuiz,
        published: input.published,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        courseId: input.courseId,
        title: input.title.trim().slice(0, 140),
        summary: input.summary.trim().slice(0, 600),
        type: input.type,
        resourceUrl: input.resourceUrl.trim().slice(0, 1000),
        body: input.body.slice(0, 20000),
        durationMinutes: Math.max(0, Math.min(1440, Math.round(input.durationMinutes || 0))),
        scheduledAt: input.scheduledAt.trim().slice(0, 40),
        coverKey: input.coverKey,
        instructor: input.instructor.trim().slice(0, 80),
        quizQuestions: cleanQuiz,
        published: input.published,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, `contents/${id}`);
  }
}

export async function removeContentItem(contentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contents', contentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contents/${contentId}`);
  }
}

export async function saveAnnouncement(
  uid: string,
  input: {
    id?: string;
    title: string;
    message: string;
    priority: AnnouncementPriority;
    pinned: boolean;
    published: boolean;
  },
): Promise<void> {
  const isEdit = Boolean(input.id);
  const id = input.id || makeSafeDocId('notice');
  const ref = doc(db, 'announcements', id);
  try {
    if (isEdit) {
      await updateDoc(ref, {
        title: input.title.trim().slice(0, 120),
        message: input.message.trim().slice(0, 2000),
        priority: input.priority,
        pinned: input.pinned,
        published: input.published,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        title: input.title.trim().slice(0, 120),
        message: input.message.trim().slice(0, 2000),
        priority: input.priority,
        pinned: input.pinned,
        published: input.published,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isEdit ? OperationType.UPDATE : OperationType.CREATE,
      `announcements/${id}`,
    );
  }
}

export async function removeAnnouncement(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${id}`);
  }
}

export async function saveUserProgress(
  uid: string,
  contentId: string,
  nextState: { completed: boolean; bookmarked: boolean; quizScore: number },
  existsAlready: boolean,
): Promise<void> {
  const ref = doc(db, 'users', uid, 'progress', contentId);
  try {
    if (existsAlready) {
      await updateDoc(ref, {
        completed: nextState.completed,
        bookmarked: nextState.bookmarked,
        quizScore: nextState.quizScore,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        contentId,
        completed: nextState.completed,
        bookmarked: nextState.bookmarked,
        quizScore: nextState.quizScore,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsAlready ? OperationType.UPDATE : OperationType.CREATE,
      `users/${uid}/progress/${contentId}`,
    );
  }
}

/**
 * Explicit admin-only action to add starter courses, sample classes, and notices (<= 10 docs).
 * Never called automatically on mount or empty snapshots.
 */
export async function seedStarterContent(adminUid: string, adminName: string): Promise<void> {
  const instructor = (adminName || 'Admin').slice(0, 80);
  const nowTs = serverTimestamp();

  const batch1 = writeBatch(db);
  batch1.set(doc(db, 'courses', 'course-science-foundations'), {
    id: 'course-science-foundations',
    title: 'Science Foundations',
    description: 'Core physics, optics, and exam-focused concept classes with concise PDF summaries.',
    instructor,
    coverKey: 'science',
    published: true,
    createdBy: adminUid,
    createdAt: nowTs,
    updatedAt: nowTs,
  });
  batch1.set(doc(db, 'courses', 'course-web-dev-bootcamp'), {
    id: 'course-web-dev-bootcamp',
    title: 'Web Development Track',
    description: 'Practical HTML, CSS, JavaScript, and modern app building classes for beginners.',
    instructor,
    coverKey: 'coding',
    published: true,
    createdBy: adminUid,
    createdAt: nowTs,
    updatedAt: nowTs,
  });
  batch1.set(doc(db, 'courses', 'course-live-mentorship'), {
    id: 'course-live-mentorship',
    title: 'Weekly Live Sessions',
    description: 'Interactive doubt-clearing classes, revision marathons, and strategy discussions.',
    instructor,
    coverKey: 'live',
    published: true,
    createdBy: adminUid,
    createdAt: nowTs,
    updatedAt: nowTs,
  });
  try {
    await batch1.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'courses');
  }

  const upcomingIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
  const batch2 = writeBatch(db);
  batch2.set(doc(db, 'contents', 'cls-starter-live'), {
    id: 'cls-starter-live',
    courseId: 'course-live-mentorship',
    title: 'Orientation & Study Roadmap Live Class',
    summary: 'Join the first live session to understand the weekly schedule, notes workflow, and doubt support.',
    type: 'live',
    resourceUrl: 'https://meet.google.com/',
    body: 'Bring your notebook and top 2 questions. We will walk through how to access recorded lectures, PDF sheets, and practice quizzes every week.',
    durationMinutes: 45,
    scheduledAt: upcomingIso,
    coverKey: 'live',
    instructor,
    quizQuestions: [],
    published: true,
    createdBy: adminUid,
    createdAt: nowTs,
    updatedAt: nowTs,
  });
  batch2.set(doc(db, 'contents', 'cls-starter-article'), {
    id: 'cls-starter-article',
    courseId: 'course-science-foundations',
    title: 'Quick Revision Guide: Light & Refraction',
    summary: 'Key laws of refraction, refractive index formula, and exam tips in a clean reading note.',
    type: 'article',
    resourceUrl: '',
    body: 'Refraction occurs when light travels from one transparent medium to another and changes speed and direction.\n\n1. First Law: The incident ray, refracted ray, and normal to the interface all lie in the same plane.\n\n2. Snell\'s Law: sin(i) / sin(r) = n2 / n1, where n is the refractive index of the medium.\n\n3. Practical Example: A glass prism disperses white light into seven colors because each wavelength bends by a slightly different angle.\n\nTip: Always verify units and draw a neat ray diagram before solving numericals.',
    durationMinutes: 10,
    scheduledAt: '',
    coverKey: 'science',
    instructor,
    quizQuestions: [],
    published: true,
    createdBy: adminUid,
    createdAt: nowTs,
    updatedAt: nowTs,
  });
  batch2.set(doc(db, 'contents', 'cls-starter-quiz'), {
    id: 'cls-starter-quiz',
    courseId: 'course-web-dev-bootcamp',
    title: 'Checkpoint Quiz: Web Fundamentals',
    summary: 'Test your basics across HTML, CSS, and JavaScript in 3 quick multiple-choice questions.',
    type: 'quiz',
    resourceUrl: '',
    body: 'Complete this short check after watching your first module lecture.',
    durationMinutes: 8,
    scheduledAt: '',
    coverKey: 'coding',
    instructor,
    quizQuestions: [
      {
        question: 'Which HTML element defines the main navigation links of a page?',
        options: ['<header>', '<nav>', '<section>', '<aside>'],
        correctIndex: 1,
        explanation: 'The <nav> element semantically wraps primary navigation links.',
      },
      {
        question: 'Which CSS property creates space between the content and its border?',
        options: ['margin', 'gap', 'padding', 'outline'],
        correctIndex: 2,
        explanation: 'Padding adds internal breathing room inside an element border.',
      },
      {
        question: 'Which array method returns a new filtered array without mutating the original?',
        options: ['push()', 'splice()', 'filter()', 'sort()'],
        correctIndex: 2,
        explanation: 'filter() creates a shallow copy containing elements that pass the predicate.',
      },
    ],
    published: true,
    createdBy: adminUid,
    createdAt: nowTs,
    updatedAt: nowTs,
  });
  batch2.set(doc(db, 'contents', 'cls-starter-pdf'), {
    id: 'cls-starter-pdf',
    courseId: 'course-science-foundations',
    title: 'Formula Sheet — Chapter 1 Summary',
    summary: 'Attach your Google Drive or PDF link in Admin Studio so students can view and download it here.',
    type: 'pdf',
    resourceUrl: '',
    body: 'Sample PDF placeholder note. Open Admin Studio -> Edit this item to paste your real Google Drive PDF sharing link.',
    durationMinutes: 15,
    scheduledAt: '',
    coverKey: 'hero',
    instructor,
    quizQuestions: [],
    published: true,
    createdBy: adminUid,
    createdAt: nowTs,
    updatedAt: nowTs,
  });
  batch2.set(doc(db, 'announcements', 'notice-welcome'), {
    id: 'notice-welcome',
    title: 'Welcome to KARTIK SIR Classes',
    message: 'All live classes, recorded lectures, study PDFs, audio lessons, and practice quizzes will be posted right here. Install this app to your phone home screen for one-tap access.',
    priority: 'important',
    pinned: true,
    published: true,
    createdBy: adminUid,
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  try {
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'contents');
  }
}
