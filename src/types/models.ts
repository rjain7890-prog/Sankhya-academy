export type ExamCategory = 'CDS' | 'NDA' | 'SSC' | 'Banking' | 'Railway' | 'Other';
export type TargetExam = 'CDS' | 'NDA' | 'SSC' | 'Banking' | 'Railway' | 'All';
export type AccessMode = 'free' | 'paid';
export type SubjectType = 'Maths' | 'Reasoning' | 'Both';
export type NoteSubject = 'Maths' | 'Reasoning';
export type TestSubject = 'Maths' | 'Reasoning' | 'Full Mock';
export type ClassType = 'live' | 'recorded';
export type LanguageMode = 'Bilingual' | 'English' | 'Hindi';
export type EnrollmentStatus = 'pending' | 'approved' | 'rejected';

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
  createdAt?: unknown;
  updatedAt?: unknown;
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

export type AppRoute = 'home' | 'classes' | 'notes' | 'tests' | 'dashboard';

export const ADMIN_EMAIL = 'rjain7890@gmail.com';
export const EXAM_OPTIONS: ExamCategory[] = ['CDS', 'NDA', 'SSC', 'Banking', 'Railway', 'Other'];
export const TARGET_EXAM_OPTIONS: TargetExam[] = ['CDS', 'NDA', 'SSC', 'Banking', 'Railway', 'All'];
