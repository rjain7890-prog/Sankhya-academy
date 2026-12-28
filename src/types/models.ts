export type ExamCategory = 'CDS' | 'NDA' | 'SSC' | 'Banking' | 'Railway' | 'Other';
export type TargetExam = 'CDS' | 'NDA' | 'SSC' | 'Banking' | 'Railway' | 'All';
export type AccessMode = 'free' | 'paid';
export type SubjectType = 'Maths' | 'Reasoning' | 'Both';
export type NoteSubject = 'Maths' | 'Reasoning';
export type TestSubject = 'Maths' | 'Reasoning' | 'Full Mock';
export type ClassType = 'live' | 'recorded';
export type LanguageMode = 'Bilingual' | 'English' | 'Hindi';
export type EnrollmentStatus = 'pending' | 'approved' | 'rejected';
export type EnrollmentItemType = 'plan' | 'note' | 'class' | 'test';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'student' | 'admin';
  targetExam: TargetExam;
  phone: string;
  hasProAccess: boolean;
  planLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassItem {
  id: string;
  title: string;
  description: string;
  exam: ExamCategory;
  subject: SubjectType;
  accessMode: AccessMode;
  price: number;
  classType: ClassType;
  scheduleText: string;
  durationMins: number;
  topic: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassLink {
  classId: string;
  accessMode: AccessMode;
  meetingUrl: string;
  recordingUrl: string;
  updatedAt?: unknown;
}

export interface StudyNote {
  id: string;
  title: string;
  summary: string;
  exam: ExamCategory;
  subject: NoteSubject;
  topic: string;
  accessMode: AccessMode;
  price: number;
  pages: number;
  readMins: number;
  language: LanguageMode;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NoteContent {
  noteId: string;
  accessMode: AccessMode;
  bodyText: string;
  downloadUrl: string;
  pdfFileName?: string;
  pdfSizeBytes?: number;
  pdfChunkCount?: number;
  updatedAt?: unknown;
}

export interface TestQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  marks: number;
  explanation: string;
}

export interface MockTest {
  id: string;
  title: string;
  description: string;
  exam: ExamCategory;
  subject: TestSubject;
  accessMode: AccessMode;
  price: number;
  durationMins: number;
  totalMarks: number;
  negativeMark: number;
  questionCount: number;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TestPaper {
  testId: string;
  accessMode: AccessMode;
  questions: TestQuestion[];
  updatedAt?: unknown;
}

export interface TestAttempt {
  id: string;
  userId: string;
  userName: string;
  testId: string;
  testTitle: string;
  exam: string;
  subject: string;
  score: number;
  totalMarks: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  accuracy: number;
  timeTakenSecs: number;
  status: 'completed';
  createdAt?: unknown;
}

export interface Enrollment {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  phone: string;
  planName: string;
  amount: number;
  exam: string;
  paymentRef: string;
  status: EnrollmentStatus;
  note: string;
  itemType?: EnrollmentItemType;
  itemId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UnlockedItem {
  itemId: string;
  itemType: 'note' | 'class' | 'test';
  title: string;
  amount: number;
  enrollmentId: string;
  unlockedAt?: unknown;
}

export interface Inquiry {
  id: string;
  userId: string;
  name: string;
  phone: string;
  exam: ExamCategory;
  message: string;
  status: 'new' | 'contacted';
  createdAt?: unknown;
}

export interface PaymentSettings {
  upiId: string;
  payeeName: string;
  paymentNote: string;
  whatsappNumber: string;
  updatedAt?: unknown;
}

export type AppRoute = 'home' | 'classes' | 'notes' | 'tests' | 'dashboard';

export const ADMIN_EMAIL = 'rjain7890@gmail.com';
export const EXAM_OPTIONS: ExamCategory[] = ['CDS', 'NDA', 'SSC', 'Banking', 'Railway', 'Other'];
export const TARGET_EXAM_OPTIONS: TargetExam[] = ['CDS', 'NDA', 'SSC', 'Banking', 'Railway', 'All'];

export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;

export function isValidUpiId(upiId: string): boolean {
  return UPI_ID_REGEX.test(upiId.trim());
}

export function buildUpiPayUri(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  planName: string;
}): string {
  const pa = encodeURIComponent(params.upiId.trim());
  const pn = encodeURIComponent((params.payeeName || 'Sankhya Academy').trim().slice(0, 60));
  const am = encodeURIComponent(Math.max(0, Number(params.amount) || 0).toFixed(2));
  const tn = encodeURIComponent((params.planName || 'Sankhya Academy Batch').trim().slice(0, 50));
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export function isItemPaid(item: { accessMode: AccessMode; price?: number }): boolean {
  return item.accessMode === 'paid' || (Number(item.price) || 0) > 0;
}
