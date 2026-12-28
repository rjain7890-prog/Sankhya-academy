import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  STARTER_CLASSES,
  STARTER_NOTES,
  STARTER_TESTS,
} from '../data/starterContent';
import type {
  ClassItem,
  ClassLink,
  Enrollment,
  EnrollmentItemType,
  ExamCategory,
  Inquiry,
  MockTest,
  NoteContent,
  PaymentSettings,
  StudyNote,
  TargetExam,
  TestAttempt,
  TestPaper,
  UserProfile,
} from '../types/models';
import { db, handleFirestoreError, OperationType } from './firebase';
import { deleteNotePdfChunks, syncNotePdfChunksAccessMode } from './pdfStorage';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function makeSlugId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// --- Public Catalog Reads ---

export async function fetchClasses(): Promise<ClassItem[]> {
  try {
    const q = query(collection(db, 'classes'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'classes');
  }
}

export async function fetchNotes(): Promise<StudyNote[]> {
  try {
    const q = query(collection(db, 'notes'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyNote, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notes');
  }
}

export async function fetchTests(): Promise<MockTest[]> {
  try {
    const q = query(collection(db, 'tests'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MockTest, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tests');
  }
}

// --- Protected Single-Doc Reads ---

export async function fetchClassLink(classId: string): Promise<ClassLink | null> {
  try {
    const snap = await getDoc(doc(db, 'classLinks', classId));
    if (!snap.exists()) return null;
    return snap.data() as ClassLink;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `classLinks/${classId}`);
  }
}

export async function fetchNoteContent(noteId: string): Promise<NoteContent | null> {
  try {
    const snap = await getDoc(doc(db, 'noteContents', noteId));
    if (!snap.exists()) return null;
    return snap.data() as NoteContent;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `noteContents/${noteId}`);
  }
}

export async function fetchTestPaper(testId: string): Promise<TestPaper | null> {
  try {
    const snap = await getDoc(doc(db, 'testPapers', testId));
    if (!snap.exists()) return null;
    return snap.data() as TestPaper;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `testPapers/${testId}`);
  }
}

// --- Student Operations ---

export async function updateMyProfile(
  uid: string,
  payload: { displayName: string; targetExam: TargetExam; phone: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clip(payload.displayName, 100) || 'Student',
      targetExam: payload.targetExam,
      phone: clip(payload.phone, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveTestAttempt(
  attempt: Omit<TestAttempt, 'id' | 'createdAt' | 'status'>
): Promise<string> {
  const attemptId = makeSlugId('att');
  try {
    await setDoc(doc(db, 'testAttempts', attemptId), {
      userId: attempt.userId,
      userName: clip(attempt.userName, 100) || 'Student',
      testId: attempt.testId,
      testTitle: clip(attempt.testTitle, 120),
      exam: clip(attempt.exam, 30),
      subject: clip(attempt.subject, 30),
      score: Number(attempt.score.toFixed(2)),
      totalMarks: attempt.totalMarks,
      correctCount: attempt.correctCount,
      wrongCount: attempt.wrongCount,
      skippedCount: attempt.skippedCount,
      accuracy: Math.max(0, Math.min(100, Math.round(attempt.accuracy))),
      timeTakenSecs: Math.max(0, Math.min(14400, Math.round(attempt.timeTakenSecs))),
      status: 'completed',
      createdAt: serverTimestamp(),
    });
    return attemptId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `testAttempts/${attemptId}`);
  }
}

export async function fetchMyTestAttempts(uid: string): Promise<TestAttempt[]> {
  try {
    const q = query(
      collection(db, 'testAttempts'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TestAttempt, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'testAttempts');
  }
}

export async function createEnrollmentRequest(payload: {
  userId: string;
  userName: string;
  userEmail: string;
  phone: string;
  planName: string;
  amount: number;
  exam: string;
  paymentRef: string;
  note: string;
  itemType?: EnrollmentItemType;
  itemId?: string;
}): Promise<string> {
  const enrollmentId = makeSlugId('enr');
  try {
    const cleanItemId = payload.itemId
      ? payload.itemId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
      : '';
    await setDoc(doc(db, 'enrollments', enrollmentId), {
      userId: payload.userId,
      userName: clip(payload.userName, 100) || 'Student',
      userEmail: clip(payload.userEmail, 150),
      phone: clip(payload.phone, 20),
      planName: clip(payload.planName, 80),
      amount: Math.max(0, Math.min(50000, Number(payload.amount) || 0)),
      exam: clip(payload.exam, 40),
      paymentRef: clip(payload.paymentRef, 80),
      status: 'pending',
      note: clip(payload.note, 300),
      ...(payload.itemType ? { itemType: payload.itemType } : {}),
      ...(cleanItemId ? { itemId: cleanItemId } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return enrollmentId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `enrollments/${enrollmentId}`);
  }
}

export async function fetchMyUnlockedItems(uid: string): Promise<string[]> {
  const path = `users/${uid}/unlockedItems`;
  try {
    const q = query(collection(db, 'users', uid, 'unlockedItems'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyEnrollments(uid: string): Promise<Enrollment[]> {
  try {
    const q = query(
      collection(db, 'enrollments'),
      where('userId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enrollments');
  }
}

export async function submitInquiry(payload: {
  userId: string;
  name: string;
  phone: string;
  exam: ExamCategory;
  message: string;
}): Promise<void> {
  const inquiryId = makeSlugId('inq');
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      userId: payload.userId,
      name: clip(payload.name, 100),
      phone: clip(payload.phone, 20),
      exam: payload.exam,
      message: clip(payload.message, 500),
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `inquiries/${inquiryId}`);
  }
}

// --- Admin / Teacher Operations ---

export async function seedStarterCurriculum(adminUid: string): Promise<void> {
  try {
    const batch = writeBatch(db);

    for (const item of STARTER_CLASSES) {
      batch.set(doc(db, 'classes', item.meta.id), {
        title: item.meta.title,
        description: item.meta.description,
        exam: item.meta.exam,
        subject: item.meta.subject,
        accessMode: item.meta.accessMode,
        price: item.meta.price,
        classType: item.meta.classType,
        scheduleText: item.meta.scheduleText,
        durationMins: item.meta.durationMins,
        topic: item.meta.topic,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'classLinks', item.meta.id), {
        classId: item.meta.id,
        accessMode: item.meta.accessMode,
        meetingUrl: item.link.meetingUrl,
        recordingUrl: item.link.recordingUrl,
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of STARTER_NOTES) {
      batch.set(doc(db, 'notes', item.meta.id), {
        title: item.meta.title,
        summary: item.meta.summary,
        exam: item.meta.exam,
        subject: item.meta.subject,
        topic: item.meta.topic,
        accessMode: item.meta.accessMode,
        price: item.meta.price,
        pages: item.meta.pages,
        readMins: item.meta.readMins,
        language: item.meta.language,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'noteContents', item.meta.id), {
        noteId: item.meta.id,
        accessMode: item.meta.accessMode,
        bodyText: item.content.bodyText,
        downloadUrl: item.content.downloadUrl,
        pdfFileName: '',
        pdfSizeBytes: 0,
        pdfChunkCount: 0,
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of STARTER_TESTS) {
      batch.set(doc(db, 'tests', item.meta.id), {
        title: item.meta.title,
        description: item.meta.description,
        exam: item.meta.exam,
        subject: item.meta.subject,
        accessMode: item.meta.accessMode,
        price: item.meta.price,
        durationMins: item.meta.durationMins,
        totalMarks: item.meta.totalMarks,
        negativeMark: item.meta.negativeMark,
        questionCount: item.meta.questionCount,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'testPapers', item.meta.id), {
        testId: item.meta.id,
        accessMode: item.meta.accessMode,
        questions: item.paper.questions,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'starter-curriculum-batch');
  }
}

export async function saveClassWithLink(
  adminUid: string,
  meta: Omit<ClassItem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  link: { meetingUrl: string; recordingUrl: string },
  existingId?: string
): Promise<string> {
  const id = existingId || makeSlugId('cls');
  try {
    const batch = writeBatch(db);
    if (existingId) {
      batch.update(doc(db, 'classes', id), {
        title: clip(meta.title, 120),
        description: clip(meta.description, 600),
        exam: meta.exam,
        subject: meta.subject,
        accessMode: meta.accessMode,
        price: meta.accessMode === 'free' ? 0 : Math.max(0, Math.min(50000, Number(meta.price) || 0)),
        classType: meta.classType,
        scheduleText: clip(meta.scheduleText, 80),
        durationMins: Math.max(10, Math.min(300, Number(meta.durationMins) || 60)),
        topic: clip(meta.topic, 80),
        updatedAt: serverTimestamp(),
      });
      batch.set(
        doc(db, 'classLinks', id),
        {
          classId: id,
          accessMode: meta.accessMode,
          meetingUrl: clip(link.meetingUrl, 400),
          recordingUrl: clip(link.recordingUrl, 400),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      batch.set(doc(db, 'classes', id), {
        title: clip(meta.title, 120),
        description: clip(meta.description, 600),
        exam: meta.exam,
        subject: meta.subject,
        accessMode: meta.accessMode,
        price: meta.accessMode === 'free' ? 0 : Math.max(0, Math.min(50000, Number(meta.price) || 0)),
        classType: meta.classType,
        scheduleText: clip(meta.scheduleText, 80),
        durationMins: Math.max(10, Math.min(300, Number(meta.durationMins) || 60)),
        topic: clip(meta.topic, 80),
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'classLinks', id), {
        classId: id,
        accessMode: meta.accessMode,
        meetingUrl: clip(link.meetingUrl, 400),
        recordingUrl: clip(link.recordingUrl, 400),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `classes/${id}`);
  }
}

export async function deleteClassWithLink(id: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'classes', id));
    batch.delete(doc(db, 'classLinks', id));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `classes/${id}`);
  }
}

export async function saveNoteWithContent(
  adminUid: string,
  meta: Omit<StudyNote, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  content: {
    bodyText: string;
    downloadUrl: string;
    pdfFileName?: string;
    pdfSizeBytes?: number;
    pdfChunkCount?: number;
  },
  existingId?: string,
  forcedId?: string
): Promise<string> {
  const id = existingId || forcedId || makeSlugId('note');
  const numericPrice = Math.max(0, Math.min(50000, Number(meta.price) || 0));
  const effectiveAccessMode =
    meta.accessMode === 'paid' || numericPrice > 0 ? 'paid' : 'free';
  const effectivePrice = effectiveAccessMode === 'free' ? 0 : numericPrice;
  const pdfFileName = clip(content.pdfFileName || '', 180);
  const pdfSizeBytes = Math.max(0, Math.min(5 * 1024 * 1024, Math.round(Number(content.pdfSizeBytes) || 0)));
  const pdfChunkCount = Math.max(0, Math.min(25, Math.round(Number(content.pdfChunkCount) || 0)));
  try {
    const batch = writeBatch(db);
    if (existingId) {
      batch.update(doc(db, 'notes', id), {
        title: clip(meta.title, 120),
        summary: clip(meta.summary, 400),
        exam: meta.exam,
        subject: meta.subject,
        topic: clip(meta.topic, 80),
        accessMode: effectiveAccessMode,
        price: effectivePrice,
        pages: Math.max(1, Math.min(500, Number(meta.pages) || 5)),
        readMins: Math.max(1, Math.min(180, Number(meta.readMins) || 10)),
        language: meta.language,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'notes', id), {
        title: clip(meta.title, 120),
        summary: clip(meta.summary, 400),
        exam: meta.exam,
        subject: meta.subject,
        topic: clip(meta.topic, 80),
        accessMode: effectiveAccessMode,
        price: effectivePrice,
        pages: Math.max(1, Math.min(500, Number(meta.pages) || 5)),
        readMins: Math.max(1, Math.min(180, Number(meta.readMins) || 10)),
        language: meta.language,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const fallbackBody =
      pdfChunkCount > 0 || content.downloadUrl.trim()
        ? 'PDF study note attached — preview or download the PDF below.'
        : 'Notes content coming soon.';
    batch.set(doc(db, 'noteContents', id), {
      noteId: id,
      accessMode: effectiveAccessMode,
      bodyText: clip(content.bodyText, 15000) || fallbackBody,
      downloadUrl: clip(content.downloadUrl, 400),
      pdfFileName,
      pdfSizeBytes,
      pdfChunkCount,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    if (existingId && pdfChunkCount > 0) {
      await syncNotePdfChunksAccessMode(id, effectiveAccessMode);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `notes/${id}`);
  }
}

export async function deleteNoteWithContent(id: string): Promise<void> {
  try {
    await deleteNotePdfChunks(id);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'notes', id));
    batch.delete(doc(db, 'noteContents', id));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `notes/${id}`);
  }
}

export async function saveTestWithPaper(
  adminUid: string,
  meta: Omit<MockTest, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  paper: Omit<TestPaper, 'testId' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || makeSlugId('test');
  const computedMarks = paper.questions.reduce((acc, q) => acc + (Number(q.marks) || 1), 0);
  try {
    const batch = writeBatch(db);
    if (existingId) {
      batch.update(doc(db, 'tests', id), {
        title: clip(meta.title, 120),
        description: clip(meta.description, 400),
        exam: meta.exam,
        subject: meta.subject,
        accessMode: meta.accessMode,
        price: meta.accessMode === 'free' ? 0 : Math.max(0, Math.min(50000, Number(meta.price) || 0)),
        durationMins: Math.max(5, Math.min(180, Number(meta.durationMins) || 15)),
        totalMarks: Math.max(1, Math.min(500, computedMarks || meta.totalMarks)),
        negativeMark: Math.max(0, Math.min(2, Number(meta.negativeMark) || 0)),
        questionCount: paper.questions.length,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'tests', id), {
        title: clip(meta.title, 120),
        description: clip(meta.description, 400),
        exam: meta.exam,
        subject: meta.subject,
        accessMode: meta.accessMode,
        price: meta.accessMode === 'free' ? 0 : Math.max(0, Math.min(50000, Number(meta.price) || 0)),
        durationMins: Math.max(5, Math.min(180, Number(meta.durationMins) || 15)),
        totalMarks: Math.max(1, Math.min(500, computedMarks || meta.totalMarks)),
        negativeMark: Math.max(0, Math.min(2, Number(meta.negativeMark) || 0)),
        questionCount: paper.questions.length,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'testPapers', id), {
      testId: id,
      accessMode: meta.accessMode,
      questions: paper.questions.slice(0, 60),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `tests/${id}`);
  }
}

export async function deleteTestWithPaper(id: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'tests', id));
    batch.delete(doc(db, 'testPapers', id));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tests/${id}`);
  }
}

export async function fetchAllEnrollments(): Promise<Enrollment[]> {
  try {
    const q = query(collection(db, 'enrollments'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enrollments');
  }
}

export async function fetchAllUsers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function fetchAllAttemptsAdmin(): Promise<TestAttempt[]> {
  try {
    const q = query(collection(db, 'testAttempts'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TestAttempt, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'testAttempts');
  }
}

export async function fetchAllInquiries(): Promise<Inquiry[]> {
  try {
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Inquiry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'inquiries');
  }
}

export async function approveEnrollment(
  enrollment: Enrollment,
  approve: boolean
): Promise<void> {
  try {
    const isSingleItem =
      (enrollment.itemType === 'note' ||
        enrollment.itemType === 'class' ||
        enrollment.itemType === 'test') &&
      Boolean(enrollment.itemId);
    const batch = writeBatch(db);
    batch.update(doc(db, 'enrollments', enrollment.id), {
      status: approve ? 'approved' : 'rejected',
      note: approve
        ? isSingleItem
          ? 'Approved by teacher. This purchased item is now unlocked in your account.'
          : 'Approved by teacher. Paid classes, notes, and tests are unlocked.'
        : 'Verification pending. Please contact teacher with valid payment details.',
      updatedAt: serverTimestamp(),
    });
    if (approve) {
      if (isSingleItem && enrollment.itemId && enrollment.itemType) {
        batch.set(doc(db, 'users', enrollment.userId, 'unlockedItems', enrollment.itemId), {
          itemId: enrollment.itemId,
          itemType: enrollment.itemType,
          title: clip(enrollment.planName, 120),
          amount: Math.max(0, Math.min(50000, Number(enrollment.amount) || 0)),
          enrollmentId: enrollment.id,
          unlockedAt: serverTimestamp(),
        });
      } else {
        batch.update(doc(db, 'users', enrollment.userId), {
          hasProAccess: true,
          planLabel: clip(enrollment.planName, 60),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `enrollments/${enrollment.id}`);
  }
}

export async function setStudentProAccess(
  userId: string,
  hasProAccess: boolean,
  planLabel: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      hasProAccess,
      planLabel: clip(planLabel, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function markInquiryContacted(inquiryId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status: 'contacted',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `inquiries/${inquiryId}`);
  }
}

// --- Payment / UPI Settings ---

export async function fetchPaymentSettings(): Promise<PaymentSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'payment'));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<PaymentSettings>;
    return {
      upiId: data.upiId || '',
      payeeName: data.payeeName || 'Sankhya Academy',
      paymentNote: data.paymentNote || '',
      whatsappNumber: data.whatsappNumber || '',
      updatedAt: data.updatedAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'settings/payment');
  }
}

export async function savePaymentSettings(payload: {
  upiId: string;
  payeeName: string;
  paymentNote: string;
  whatsappNumber: string;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'payment'), {
      upiId: clip(payload.upiId, 100),
      payeeName: clip(payload.payeeName, 80) || 'Sankhya Academy',
      paymentNote: clip(payload.paymentNote, 250),
      whatsappNumber: clip(payload.whatsappNumber.replace(/[^\d+\s-]/g, ''), 20),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/payment');
  }
}
