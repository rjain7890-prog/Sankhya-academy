import { CheckCircle2, FileText, Loader2, Plus, QrCode, Trash2, Upload, X, XCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  approveEnrollment,
  deleteClassWithLink,
  deleteNoteWithContent,
  deleteTestWithPaper,
  fetchAllAttemptsAdmin,
  fetchAllEnrollments,
  fetchAllInquiries,
  fetchAllUsers,
  fetchClassLink,
  fetchNoteContent,
  fetchPaymentSettings,
  fetchTestPaper,
  markInquiryContacted,
  saveClassWithLink,
  saveNoteWithContent,
  savePaymentSettings,
  saveTestWithPaper,
  seedStarterCurriculum,
  setStudentProAccess,
} from '../lib/firestoreApi';
import {
  deleteNotePdfChunks,
  fileToPdfChunks,
  formatFileSize,
  uploadNotePdfChunks,
  validatePdfFile,
} from '../lib/pdfStorage';
import {
  buildUpiPayUri,
  EXAM_OPTIONS,
  isItemPaid,
  isValidUpiId,
  type AccessMode,
  type ClassItem,
  type ClassType,
  type Enrollment,
  type ExamCategory,
  type Inquiry,
  type LanguageMode,
  type MockTest,
  type NoteSubject,
  type StudyNote,
  type SubjectType,
  type TestAttempt,
  type TestQuestion,
  type TestSubject,
  type UserProfile,
} from '../types/models';

interface TeacherPanelProps {
  classes: ClassItem[];
  notes: StudyNote[];
  tests: MockTest[];
  usingStarterData: boolean;
  onRefreshCatalog: () => Promise<void>;
}

type Tab = 'classes' | 'notes' | 'tests' | 'students' | 'payments';

export function TeacherPanel({
  classes,
  notes,
  tests,
  usingStarterData,
  onRefreshCatalog,
}: TeacherPanelProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('classes');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);

  // Class form state
  const [editingClassId, setEditingClassId] = useState<string | undefined>(undefined);
  const [clsTitle, setClsTitle] = useState('');
  const [clsDesc, setClsDesc] = useState('');
  const [clsExam, setClsExam] = useState<ExamCategory>('CDS');
  const [clsSubject, setClsSubject] = useState<SubjectType>('Maths');
  const [clsMode, setClsMode] = useState<AccessMode>('free');
  const [clsPrice, setClsPrice] = useState(0);
  const [clsType, setClsType] = useState<ClassType>('live');
  const [clsSchedule, setClsSchedule] = useState('Mon, Wed, Fri · 7:00 PM IST');
  const [clsDuration, setClsDuration] = useState(60);
  const [clsTopic, setClsTopic] = useState('Trigonometry');
  const [clsMeetUrl, setClsMeetUrl] = useState('');
  const [clsRecUrl, setClsRecUrl] = useState('');

  // Note form state
  const [editingNoteId, setEditingNoteId] = useState<string | undefined>(undefined);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSummary, setNoteSummary] = useState('');
  const [noteExam, setNoteExam] = useState<ExamCategory>('SSC');
  const [noteSubject, setNoteSubject] = useState<NoteSubject>('Maths');
  const [noteTopic, setNoteTopic] = useState('');
  const [noteMode, setNoteMode] = useState<AccessMode>('free');
  const [notePrice, setNotePrice] = useState(0);
  const [notePages, setNotePages] = useState(8);
  const [noteReadMins, setNoteReadMins] = useState(10);
  const [noteLang, setNoteLang] = useState<LanguageMode>('Bilingual');
  const [noteBody, setNoteBody] = useState('');
  const [noteDownloadUrl, setNoteDownloadUrl] = useState('');
  const [notePdfFile, setNotePdfFile] = useState<File | null>(null);
  const [existingPdfName, setExistingPdfName] = useState('');
  const [existingPdfSize, setExistingPdfSize] = useState(0);
  const [existingPdfChunks, setExistingPdfChunks] = useState(0);
  const [removeExistingPdf, setRemoveExistingPdf] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [pdfUploadProgress, setPdfUploadProgress] = useState('');

  // UPI / Payment settings state
  const [upiId, setUpiId] = useState('');
  const [savedUpiId, setSavedUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('Sankhya Academy');
  const [paymentNote, setPaymentNote] = useState(
    'Payment karne ke baad 12-digit UTR / Transaction ID enter karke submit karein.'
  );
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);
  const [showInlineUpiEditor, setShowInlineUpiEditor] = useState(false);

  // Test form state
  const [editingTestId, setEditingTestId] = useState<string | undefined>(undefined);
  const [testTitle, setTestTitle] = useState('');
  const [testDesc, setTestDesc] = useState('');
  const [testExam, setTestExam] = useState<ExamCategory>('SSC');
  const [testSubject, setTestSubject] = useState<TestSubject>('Maths');
  const [testMode, setTestMode] = useState<AccessMode>('free');
  const [testPrice, setTestPrice] = useState(0);
  const [testDuration, setTestDuration] = useState(15);
  const [testNegative, setTestNegative] = useState(0.25);
  const [testQuestions, setTestQuestions] = useState<TestQuestion[]>([
    {
      id: 'q1',
      prompt: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      marks: 2,
      explanation: '',
    },
  ]);

  const loadAdminRecords = useCallback(async () => {
    try {
      const [enr, usr, att, inq, pay] = await Promise.all([
        fetchAllEnrollments(),
        fetchAllUsers(),
        fetchAllAttemptsAdmin(),
        fetchAllInquiries(),
        fetchPaymentSettings().catch(() => null),
      ]);
      setEnrollments(enr);
      setStudents(usr);
      setAttempts(att);
      setInquiries(inq);
      if (pay) {
        setUpiId(pay.upiId || '');
        setSavedUpiId(pay.upiId || '');
        setPayeeName(pay.payeeName || 'Sankhya Academy');
        setPaymentNote(
          pay.paymentNote ||
            'Payment karne ke baad 12-digit UTR / Transaction ID enter karke submit karein.'
        );
        setWhatsappNumber(pay.whatsappNumber || '');
      }
    } catch (err) {
      console.error('Could not load admin records:', err);
    }
  }, []);

  useEffect(() => {
    void loadAdminRecords();
  }, [loadAdminRecords]);

  const flash = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
    window.setTimeout(() => {
      setStatusMsg('');
      setErrorMsg('');
    }, 4500);
  };

  const handleSeed = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedStarterCurriculum(user.uid);
      await onRefreshCatalog();
      flash('Starter classes, notes, and mock tests published to Firestore.');
    } catch {
      flash('Failed to publish starter content.', true);
    } finally {
      setSeeding(false);
    }
  };

  const resetClassForm = () => {
    setEditingClassId(undefined);
    setClsTitle('');
    setClsDesc('');
    setClsMode('free');
    setClsPrice(0);
    setClsTopic('');
    setClsMeetUrl('');
    setClsRecUrl('');
  };

  const handleEditClass = async (item: ClassItem) => {
    setEditingClassId(item.id);
    setClsTitle(item.title);
    setClsDesc(item.description);
    setClsExam(item.exam);
    setClsSubject(item.subject);
    setClsMode(item.accessMode);
    setClsPrice(item.price);
    setClsType(item.classType);
    setClsSchedule(item.scheduleText);
    setClsDuration(item.durationMins);
    setClsTopic(item.topic);
    try {
      const link = await fetchClassLink(item.id);
      setClsMeetUrl(link?.meetingUrl || '');
      setClsRecUrl(link?.recordingUrl || '');
    } catch {
      setClsMeetUrl('');
      setClsRecUrl('');
    }
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await saveClassWithLink(
        user.uid,
        {
          title: clsTitle,
          description: clsDesc,
          exam: clsExam,
          subject: clsSubject,
          accessMode: clsMode,
          price: clsMode === 'free' ? 0 : clsPrice,
          classType: clsType,
          scheduleText: clsSchedule,
          durationMins: clsDuration,
          topic: clsTopic || 'General',
        },
        { meetingUrl: clsMeetUrl, recordingUrl: clsRecUrl },
        editingClassId
      );
      resetClassForm();
      await onRefreshCatalog();
      flash('Class saved successfully.');
    } catch {
      flash('Could not save class. Ensure URLs start with https://', true);
    }
  };

  const resetNoteForm = () => {
    setEditingNoteId(undefined);
    setNoteTitle('');
    setNoteSummary('');
    setNoteTopic('');
    setNoteMode('free');
    setNotePrice(0);
    setNoteBody('');
    setNoteDownloadUrl('');
    setNotePdfFile(null);
    setExistingPdfName('');
    setExistingPdfSize(0);
    setExistingPdfChunks(0);
    setRemoveExistingPdf(false);
    setPdfUploadProgress('');
  };

  const handleEditNote = async (item: StudyNote) => {
    setEditingNoteId(item.id);
    setNoteTitle(item.title);
    setNoteSummary(item.summary);
    setNoteExam(item.exam);
    setNoteSubject(item.subject);
    setNoteTopic(item.topic);
    setNoteMode(isItemPaid(item) ? 'paid' : 'free');
    setNotePrice(item.price);
    setNotePages(item.pages);
    setNoteReadMins(item.readMins);
    setNoteLang(item.language);
    setNotePdfFile(null);
    setRemoveExistingPdf(false);
    setPdfUploadProgress('');
    try {
      const content = await fetchNoteContent(item.id);
      setNoteBody(content?.bodyText || '');
      setNoteDownloadUrl(content?.downloadUrl || '');
      setExistingPdfName(content?.pdfFileName || '');
      setExistingPdfSize(content?.pdfSizeBytes || 0);
      setExistingPdfChunks(content?.pdfChunkCount || 0);
    } catch {
      setNoteBody('');
      setNoteDownloadUrl('');
      setExistingPdfName('');
      setExistingPdfSize(0);
      setExistingPdfChunks(0);
    }
  };

  const handlePdfFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validatePdfFile(file);
    if (validationError) {
      flash(validationError, true);
      e.target.value = '';
      return;
    }
    setNotePdfFile(file);
    setRemoveExistingPdf(false);
    e.target.value = '';
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (noteMode === 'paid' && (!Number.isFinite(notePrice) || notePrice < 1)) {
      flash('Paid note ke liye kam se kam ₹1 price enter karein.', true);
      return;
    }
    const hasPdfAfterSave =
      Boolean(notePdfFile) || (!removeExistingPdf && existingPdfChunks > 0) || Boolean(noteDownloadUrl.trim());
    if (!noteBody.trim() && !hasPdfAfterSave) {
      flash('Please write note text, upload a PDF file, or paste a PDF link.', true);
      return;
    }
    setSavingNote(true);
    setPdfUploadProgress('');
    try {
      const targetNoteId =
        editingNoteId ||
        `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`.replace(
          /[^a-zA-Z0-9_-]/g,
          ''
        );
      let pdfFileName = removeExistingPdf ? '' : existingPdfName;
      let pdfSizeBytes = removeExistingPdf ? 0 : existingPdfSize;
      let pdfChunkCount = removeExistingPdf ? 0 : existingPdfChunks;

      const effectiveNoteMode: AccessMode =
        noteMode === 'paid' || (Number(notePrice) || 0) > 0 ? 'paid' : 'free';
      const effectiveNotePrice = effectiveNoteMode === 'free' ? 0 : Math.round(notePrice);

      if (notePdfFile) {
        setPdfUploadProgress('Preparing PDF...');
        const prepared = await fileToPdfChunks(notePdfFile);
        setPdfUploadProgress(`Uploading PDF (0/${prepared.chunks.length})...`);
        await uploadNotePdfChunks(
          targetNoteId,
          effectiveNoteMode,
          prepared.chunks,
          (cur, total) => {
            setPdfUploadProgress(`Uploading PDF (${cur}/${total})...`);
          },
          Boolean(editingNoteId)
        );
        pdfFileName = prepared.fileName;
        pdfSizeBytes = prepared.sizeBytes;
        pdfChunkCount = prepared.chunks.length;
      }

      await saveNoteWithContent(
        user.uid,
        {
          title: noteTitle,
          summary: noteSummary,
          exam: noteExam,
          subject: noteSubject,
          topic: noteTopic || 'General',
          accessMode: effectiveNoteMode,
          price: effectiveNotePrice,
          pages: notePages,
          readMins: noteReadMins,
          language: noteLang,
        },
        {
          bodyText: noteBody,
          downloadUrl: noteDownloadUrl,
          pdfFileName,
          pdfSizeBytes,
          pdfChunkCount,
        },
        editingNoteId,
        targetNoteId
      );

      if (noteMode === 'paid' && upiId.trim() && isValidUpiId(upiId)) {
        await savePaymentSettings({
          upiId: upiId.trim(),
          payeeName: payeeName.trim() || 'Sankhya Academy',
          paymentNote: paymentNote.trim(),
          whatsappNumber: whatsappNumber.trim(),
        }).catch(() => {});
        setSavedUpiId(upiId.trim());
        setShowInlineUpiEditor(false);
      }

      if (!notePdfFile && removeExistingPdf && editingNoteId) {
        await deleteNotePdfChunks(editingNoteId);
      }

      resetNoteForm();
      await onRefreshCatalog();
      flash(notePdfFile ? 'Study note & PDF uploaded successfully.' : 'Study note saved successfully.');
    } catch {
      flash('Could not save study note or upload PDF. Please try again.', true);
    } finally {
      setSavingNote(false);
      setPdfUploadProgress('');
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUpi = upiId.trim();
    if (trimmedUpi && !isValidUpiId(trimmedUpi)) {
      flash('Please enter a valid UPI ID (example: yourname@okicici or 9876543210@ybl).', true);
      return;
    }
    setSavingPayment(true);
    try {
      await savePaymentSettings({
        upiId: trimmedUpi,
        payeeName: payeeName.trim() || 'Sankhya Academy',
        paymentNote: paymentNote.trim(),
        whatsappNumber: whatsappNumber.trim(),
      });
      setSavedUpiId(trimmedUpi);
      setShowInlineUpiEditor(false);
      flash('UPI payment settings saved. Students can now pay directly via UPI.');
    } catch {
      flash('Could not save UPI settings. Please try again.', true);
    } finally {
      setSavingPayment(false);
    }
  };

  const resetTestForm = () => {
    setEditingTestId(undefined);
    setTestTitle('');
    setTestDesc('');
    setTestMode('free');
    setTestPrice(0);
    setTestDuration(15);
    setTestNegative(0.25);
    setTestQuestions([
      {
        id: 'q1',
        prompt: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        marks: 2,
        explanation: '',
      },
    ]);
  };

  const handleEditTest = async (item: MockTest) => {
    setEditingTestId(item.id);
    setTestTitle(item.title);
    setTestDesc(item.description);
    setTestExam(item.exam);
    setTestSubject(item.subject);
    setTestMode(item.accessMode);
    setTestPrice(item.price);
    setTestDuration(item.durationMins);
    setTestNegative(item.negativeMark);
    try {
      const paper = await fetchTestPaper(item.id);
      if (paper?.questions?.length) {
        setTestQuestions(paper.questions);
      }
    } catch {
      // keep existing
    }
  };

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const validQs = testQuestions.filter((q) => q.prompt.trim().length > 2);
    if (validQs.length === 0) {
      flash('Please enter at least 1 valid question.', true);
      return;
    }
    try {
      await saveTestWithPaper(
        user.uid,
        {
          title: testTitle,
          description: testDesc,
          exam: testExam,
          subject: testSubject,
          accessMode: testMode,
          price: testMode === 'free' ? 0 : testPrice,
          durationMins: testDuration,
          totalMarks: validQs.reduce((s, q) => s + (Number(q.marks) || 1), 0),
          negativeMark: testNegative,
          questionCount: validQs.length,
        },
        {
          accessMode: testMode,
          questions: validQs,
        },
        editingTestId
      );
      resetTestForm();
      await onRefreshCatalog();
      flash('Mock test saved with all questions.');
    } catch {
      flash('Could not save mock test.', true);
    }
  };

  const pendingEnrollments = enrollments.filter((e) => e.status === 'pending').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 mb-1">Teacher Admin Studio</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Manage Classes, Notes & Tests
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Add or edit content in Free or Paid mode, build mock tests, and approve student enrollments.
          </p>
        </div>

        {usingStarterData && (
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            {seeding ? 'Publishing...' : 'Publish Starter Curriculum to Database'}
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="px-4 py-3 text-sm font-medium text-[#047857] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="px-4 py-3 text-sm font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg">
          {errorMsg}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Classes</p>
          <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">{classes.length}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Study Notes</p>
          <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">{notes.length}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Mock Tests</p>
          <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">{tests.length}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pending Requests</p>
          <p className="font-mono tabular-nums text-xl font-semibold text-[#B45309] dark:text-amber-400">
            {pendingEnrollments}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Test Attempts</p>
          <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">
            {attempts.length}
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
        {(
          [
            { id: 'classes', label: 'Manage Classes' },
            { id: 'notes', label: 'Manage Notes' },
            { id: 'tests', label: 'Manage Tests' },
            { id: 'students', label: `Students & Requests (${pendingEnrollments})` },
            { id: 'payments', label: 'UPI & QR Settings' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Classes */}
      {tab === 'classes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleSaveClass(e)}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingClassId ? 'Edit Class' : 'Add New Class'}
              </h2>
              {editingClassId && (
                <button type="button" onClick={resetClassForm} className="text-xs text-slate-500 dark:text-slate-400 hover:underline">
                  Cancel edit
                </button>
              )}
            </div>

            <input
              required
              type="text"
              placeholder="Class title (e.g., CDS Geometry Live Batch)"
              value={clsTitle}
              onChange={(e) => setClsTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <textarea
              rows={2}
              placeholder="Short description for students"
              value={clsDesc}
              onChange={(e) => setClsDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={clsExam}
                onChange={(e) => setClsExam(e.target.value as ExamCategory)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                {EXAM_OPTIONS.map((ex) => (
                  <option key={ex} value={ex}>{ex}</option>
                ))}
              </select>
              <select
                value={clsSubject}
                onChange={(e) => setClsSubject(e.target.value as SubjectType)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                <option value="Maths">Maths</option>
                <option value="Reasoning">Reasoning</option>
                <option value="Both">Both</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={clsMode}
                onChange={(e) => setClsMode(e.target.value as AccessMode)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                <option value="free">Free</option>
                <option value="paid">Paid</option>
              </select>
              <input
                type="number"
                min={0}
                disabled={clsMode === 'free'}
                value={clsPrice}
                onChange={(e) => setClsPrice(Number(e.target.value))}
                placeholder="Price ₹"
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:text-slate-400 dark:disabled:text-slate-500"
              />
              <select
                value={clsType}
                onChange={(e) => setClsType(e.target.value as ClassType)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                <option value="live">Live</option>
                <option value="recorded">Recorded</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="text"
                placeholder="Schedule (e.g., Mon-Fri 7 PM)"
                value={clsSchedule}
                onChange={(e) => setClsSchedule(e.target.value)}
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
              <input
                type="number"
                min={10}
                max={300}
                value={clsDuration}
                onChange={(e) => setClsDuration(Number(e.target.value))}
                placeholder="Minutes"
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>
            <input
              required
              type="text"
              placeholder="Topic (e.g., Trigonometry)"
              value={clsTopic}
              onChange={(e) => setClsTopic(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <input
              type="url"
              placeholder="Live Meeting URL (https://meet.google.com/...)"
              value={clsMeetUrl}
              onChange={(e) => setClsMeetUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <input
              type="url"
              placeholder="Recording Video URL (https://youtube.com/...)"
              value={clsRecUrl}
              onChange={(e) => setClsRecUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg"
            >
              {editingClassId ? 'Update Class' : 'Publish Class'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Published Classes</h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {classes.map((item) => (
                <div key={item.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.exam} · {item.subject} ·{' '}
                      <span className={item.accessMode === 'free' ? 'text-[#047857] dark:text-emerald-400 font-semibold' : 'text-[#B45309] dark:text-amber-400 font-semibold'}>
                        {item.accessMode === 'free' ? 'Free' : `Paid ₹${item.price}`}
                      </span>
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleEditClass(item)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                    >
                      Edit
                    </button>
                    {!usingStarterData && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteClassWithLink(item.id);
                          await onRefreshCatalog();
                          flash('Class deleted.');
                        }}
                        aria-label={`Delete ${item.title}`}
                        className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Notes */}
      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleSaveNote(e)}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingNoteId ? 'Edit Study Note' : 'Add Study Note'}
              </h2>
              {editingNoteId && (
                <button type="button" onClick={resetNoteForm} className="text-xs text-slate-500 dark:text-slate-400 hover:underline">
                  Cancel edit
                </button>
              )}
            </div>

            <input
              required
              type="text"
              placeholder="Note title (e.g., Ratio & Proportion Formula Sheet)"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <textarea
              rows={2}
              placeholder="Short summary"
              value={noteSummary}
              onChange={(e) => setNoteSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={noteExam}
                onChange={(e) => setNoteExam(e.target.value as ExamCategory)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                {EXAM_OPTIONS.map((ex) => (
                  <option key={ex} value={ex}>{ex}</option>
                ))}
              </select>
              <select
                value={noteSubject}
                onChange={(e) => setNoteSubject(e.target.value as NoteSubject)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                <option value="Maths">Maths</option>
                <option value="Reasoning">Reasoning</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="note-access-mode">
                  Access Mode
                </label>
                <select
                  id="note-access-mode"
                  value={noteMode}
                  onChange={(e) => {
                    const next = e.target.value as AccessMode;
                    setNoteMode(next);
                    if (next === 'free') setNotePrice(0);
                  }}
                  className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="note-lang">
                  Language
                </label>
                <select
                  id="note-lang"
                  value={noteLang}
                  onChange={(e) => setNoteLang(e.target.value as LanguageMode)}
                  className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="Bilingual">Bilingual</option>
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>
            </div>

            {noteMode === 'paid' && (
              <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-lg space-y-1.5">
                <label
                  className="block text-xs font-semibold text-[#B45309] dark:text-amber-300"
                  htmlFor="note-paid-price"
                >
                  Set Price / Amount (₹) for this Paid PDF Note *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-700 dark:text-slate-200 pointer-events-none">
                    ₹
                  </span>
                  <input
                    id="note-paid-price"
                    type="number"
                    required
                    min={1}
                    max={50000}
                    step="1"
                    inputMode="numeric"
                    value={notePrice > 0 ? notePrice : ''}
                    onChange={(e) => setNotePrice(e.target.value === '' ? 0 : Number(e.target.value))}
                    placeholder="Enter amount (e.g., 99, 199, 499)"
                    className="w-full pl-8 pr-3 py-2.5 text-sm font-semibold bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-amber-300 dark:border-amber-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <p className="text-[11px] text-amber-800 dark:text-amber-300/90">
                  Students will pay this exact amount via your UPI ID & auto-generated QR code.
                </p>

                {/* Inline UPI & QR Code Setup right inside Paid box */}
                <div className="pt-2.5 mt-2 border-t border-amber-200 dark:border-amber-800/70 space-y-2.5">
                  {isValidUpiId(savedUpiId) && !showInlineUpiEditor ? (
                    <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-lg p-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="bg-white p-1 rounded border border-slate-200 shrink-0">
                          <QRCodeSVG
                            value={buildUpiPayUri({
                              upiId: savedUpiId,
                              payeeName: payeeName || 'Sankhya Academy',
                              amount: notePrice > 0 ? notePrice : 99,
                              planName: noteTitle || 'Paid PDF Note',
                            })}
                            size={44}
                            level="M"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#047857] dark:text-emerald-400">
                            UPI & QR Code Active
                          </p>
                          <p className="text-xs font-mono text-slate-900 dark:text-slate-100 truncate">
                            {savedUpiId.trim()}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowInlineUpiEditor(true)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline shrink-0"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <QrCode className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400" />
                          Add Your UPI ID (Auto QR Code)
                        </p>
                        {isValidUpiId(savedUpiId) && (
                          <button
                            type="button"
                            onClick={() => {
                              setUpiId(savedUpiId);
                              setShowInlineUpiEditor(false);
                            }}
                            className="text-[11px] text-slate-500 dark:text-slate-400 hover:underline"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder="e.g., yourname@okicici or 9876543210@ybl"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
                      />
                      <input
                        type="text"
                        maxLength={80}
                        placeholder="Academy / Payee Name (e.g., Sankhya Academy)"
                        value={payeeName}
                        onChange={(e) => setPayeeName(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
                      />
                      {isValidUpiId(upiId) && (
                        <div className="flex items-center gap-3 pt-1">
                          <div className="bg-white p-1.5 rounded border border-slate-200 shrink-0">
                            <QRCodeSVG
                              value={buildUpiPayUri({
                                upiId,
                                payeeName: payeeName || 'Sankhya Academy',
                                amount: notePrice > 0 ? notePrice : 99,
                                planName: noteTitle || 'Paid PDF Note',
                              })}
                              size={56}
                              level="M"
                            />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <p className="text-[11px] text-[#047857] dark:text-emerald-400 font-medium">
                              QR preview ready for ₹{notePrice > 0 ? notePrice : 99}
                            </p>
                            <button
                              type="button"
                              disabled={savingPayment}
                              onClick={async () => {
                                setSavingPayment(true);
                                try {
                                  const cleanUpi = upiId.trim();
                                  await savePaymentSettings({
                                    upiId: cleanUpi,
                                    payeeName: payeeName.trim() || 'Sankhya Academy',
                                    paymentNote: paymentNote.trim(),
                                    whatsappNumber: whatsappNumber.trim(),
                                  });
                                  setSavedUpiId(cleanUpi);
                                  setShowInlineUpiEditor(false);
                                  flash('UPI ID & QR code saved!');
                                } catch {
                                  flash('Could not save UPI ID.', true);
                                } finally {
                                  setSavingPayment(false);
                                }
                              }}
                              className="px-3 py-1.5 text-[11px] font-semibold text-white bg-[#047857] hover:bg-emerald-800 rounded-md disabled:opacity-60"
                            >
                              {savingPayment ? 'Saving...' : 'Save UPI & QR'}
                            </button>
                          </div>
                        </div>
                      )}
                      {upiId.trim().length > 0 && !isValidUpiId(upiId) && (
                        <p className="text-[11px] text-red-600 dark:text-red-400">
                          Valid format: name@okicici, name@paytm, ya 9876543210@ybl
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3">
              <input
                required
                type="text"
                placeholder="Topic"
                value={noteTopic}
                onChange={(e) => setNoteTopic(e.target.value)}
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
              <input
                type="number"
                min={1}
                value={notePages}
                onChange={(e) => setNotePages(Number(e.target.value))}
                placeholder="Pages"
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
              <input
                type="number"
                min={1}
                value={noteReadMins}
                onChange={(e) => setNoteReadMins(Number(e.target.value))}
                placeholder="Read mins"
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>
            <textarea
              rows={5}
              placeholder="Write formulas, shortcuts, or summary text (optional if PDF is attached)..."
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg font-mono"
            />

            {/* Direct PDF Upload */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400" />
                  Upload PDF File (max 5 MB)
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  Choose PDF
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {notePdfFile ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {notePdfFile.name}
                    </p>
                    <p className="text-[11px] text-[#047857] dark:text-emerald-400 font-mono">
                      Ready to upload · {formatFileSize(notePdfFile.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotePdfFile(null)}
                    aria-label="Remove selected PDF"
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : !removeExistingPdf && existingPdfChunks > 0 ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {existingPdfName || 'Attached PDF'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      Currently uploaded · {formatFileSize(existingPdfSize)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRemoveExistingPdf(true)}
                    className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline shrink-0"
                  >
                    Remove PDF
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {removeExistingPdf
                    ? 'Attached PDF will be removed when you click Update Note.'
                    : 'Students can preview & download this PDF right inside the app (Free/Paid protected).'}
                </p>
              )}
            </div>

            <input
              type="url"
              placeholder="Or paste large PDF Google Drive URL (optional, https://...)"
              value={noteDownloadUrl}
              onChange={(e) => setNoteDownloadUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <button
              type="submit"
              disabled={savingNote}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg"
            >
              {savingNote && <Loader2 className="w-4 h-4 animate-spin" />}
              {savingNote
                ? pdfUploadProgress || 'Saving note...'
                : editingNoteId
                ? 'Update Note'
                : 'Publish Note'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Published Study Notes</h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {notes.map((item) => (
                <div key={item.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.exam} · {item.subject} · {item.language} ·{' '}
                      <span className={!isItemPaid(item) ? 'text-[#047857] dark:text-emerald-400 font-semibold' : 'text-[#B45309] dark:text-amber-400 font-semibold'}>
                        {!isItemPaid(item) ? 'Free' : `Paid ₹${item.price} · Locked`}
                      </span>
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleEditNote(item)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                    >
                      Edit
                    </button>
                    {!usingStarterData && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteNoteWithContent(item.id);
                          await onRefreshCatalog();
                          flash('Study note deleted.');
                        }}
                        aria-label={`Delete ${item.title}`}
                        className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Tests */}
      {tab === 'tests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleSaveTest(e)}
            className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingTestId ? 'Edit Mock Test' : 'Create Online Mock Test'}
              </h2>
              {editingTestId && (
                <button type="button" onClick={resetTestForm} className="text-xs text-slate-500 dark:text-slate-400 hover:underline">
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                type="text"
                placeholder="Test title"
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
              <select
                value={testExam}
                onChange={(e) => setTestExam(e.target.value as ExamCategory)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                {EXAM_OPTIONS.map((ex) => (
                  <option key={ex} value={ex}>{ex}</option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Test instructions or syllabus scope"
              value={testDesc}
              onChange={(e) => setTestDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <select
                value={testSubject}
                onChange={(e) => setTestSubject(e.target.value as TestSubject)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                <option value="Maths">Maths</option>
                <option value="Reasoning">Reasoning</option>
                <option value="Full Mock">Full Mock</option>
              </select>
              <select
                value={testMode}
                onChange={(e) => setTestMode(e.target.value as AccessMode)}
                className="px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              >
                <option value="free">Free</option>
                <option value="paid">Paid</option>
              </select>
              <input
                type="number"
                min={0}
                disabled={testMode === 'free'}
                value={testPrice}
                onChange={(e) => setTestPrice(Number(e.target.value))}
                placeholder="₹ Price"
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:text-slate-400 dark:disabled:text-slate-500"
              />
              <input
                type="number"
                min={5}
                max={180}
                value={testDuration}
                onChange={(e) => setTestDuration(Number(e.target.value))}
                placeholder="Mins"
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
              <input
                type="number"
                step="0.05"
                min={0}
                max={2}
                value={testNegative}
                onChange={(e) => setTestNegative(Number(e.target.value))}
                placeholder="Neg mark"
                className="px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Questions ({testQuestions.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setTestQuestions((prev) => [
                      ...prev,
                      {
                        id: `q${prev.length + 1}`,
                        prompt: '',
                        options: ['', '', '', ''],
                        correctIndex: 0,
                        marks: 2,
                        explanation: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 bg-[#1D4ED8]/10 dark:bg-blue-500/20 hover:bg-[#1D4ED8]/15 dark:hover:bg-blue-500/30 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Question
                </button>
              </div>

              {testQuestions.map((q, idx) => (
                <div key={q.id} className="p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">Q{idx + 1}</span>
                    {testQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setTestQuestions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-xs text-red-600 dark:text-red-400 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    required
                    type="text"
                    placeholder="Question text"
                    value={q.prompt}
                    onChange={(e) => {
                      const next = [...testQuestions];
                      next[idx] = { ...q, prompt: e.target.value };
                      setTestQuestions(next);
                    }}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => (
                      <input
                        key={`${q.id}-o-${optIdx}`}
                        required
                        type="text"
                        placeholder={`Option ${['A', 'B', 'C', 'D'][optIdx]}`}
                        value={opt}
                        onChange={(e) => {
                          const opts: [string, string, string, string] = [...q.options] as [
                            string,
                            string,
                            string,
                            string,
                          ];
                          opts[optIdx] = e.target.value;
                          const next = [...testQuestions];
                          next[idx] = { ...q, options: opts };
                          setTestQuestions(next);
                        }}
                        className="px-3 py-1.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <select
                      value={q.correctIndex}
                      onChange={(e) => {
                        const next = [...testQuestions];
                        next[idx] = { ...q, correctIndex: Number(e.target.value) };
                        setTestQuestions(next);
                      }}
                      className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                    >
                      <option value={0}>Correct: A</option>
                      <option value={1}>Correct: B</option>
                      <option value={2}>Correct: C</option>
                      <option value={3}>Correct: D</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={q.marks}
                      onChange={(e) => {
                        const next = [...testQuestions];
                        next[idx] = { ...q, marks: Number(e.target.value) };
                        setTestQuestions(next);
                      }}
                      placeholder="Marks"
                      className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Step-by-step explanation"
                    value={q.explanation}
                    onChange={(e) => {
                      const next = [...testQuestions];
                      next[idx] = { ...q, explanation: e.target.value };
                      setTestQuestions(next);
                    }}
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg"
            >
              {editingTestId ? 'Update Mock Test' : 'Publish Mock Test'}
            </button>
          </form>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Published Tests</h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {tests.map((item) => (
                <div key={item.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.exam} · {item.questionCount} Qs ·{' '}
                      <span className={item.accessMode === 'free' ? 'text-[#047857] dark:text-emerald-400 font-semibold' : 'text-[#B45309] dark:text-amber-400 font-semibold'}>
                        {item.accessMode === 'free' ? 'Free' : `Paid ₹${item.price}`}
                      </span>
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleEditTest(item)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                    >
                      Edit
                    </button>
                    {!usingStarterData && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteTestWithPaper(item.id);
                          await onRefreshCatalog();
                          flash('Mock test deleted.');
                        }}
                        aria-label={`Delete ${item.title}`}
                        className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Students, Enrollments & Inquiries */}
      {tab === 'students' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">Paid Enrollment Requests</h2>
            {enrollments.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No enrollment requests yet.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {enrollments.map((enr) => (
                  <div key={enr.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {enr.userName} · <span className="text-[#1D4ED8] dark:text-blue-400">{enr.planName}</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {enr.userEmail} · Phone: {enr.phone} · Exam: {enr.exam} · ₹{enr.amount}
                        {enr.paymentRef ? ` · Ref: ${enr.paymentRef}` : ''}
                      </p>
                      {enr.note && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{enr.note}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {enr.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              const isSingle = Boolean(enr.itemId && enr.itemType && enr.itemType !== 'plan');
                              await approveEnrollment(enr, true);
                              await loadAdminRecords();
                              flash(
                                isSingle
                                  ? `Approved ${enr.userName} and unlocked "${enr.planName}".`
                                  : `Approved ${enr.userName} and unlocked Paid Pro access.`
                              );
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#047857] hover:bg-emerald-800 dark:hover:bg-emerald-600 rounded-lg"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {enr.itemId && enr.itemType && enr.itemType !== 'plan'
                              ? 'Unlock Item'
                              : 'Approve & Unlock'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await approveEnrollment(enr, false);
                              await loadAdminRecords();
                              flash(`Marked request rejected.`);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </>
                      ) : (
                        <span
                          className={`text-xs font-semibold ${
                            enr.status === 'approved' ? 'text-[#047857] dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {enr.status === 'approved' ? 'Approved' : 'Rejected'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">Registered Students</h2>
            {students.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No students registered yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-4 font-medium">Student</th>
                      <th className="py-2 px-3 font-medium">Exam</th>
                      <th className="py-2 px-3 font-medium">Access Mode</th>
                      <th className="py-2 pl-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {students.map((st) => (
                      <tr key={st.uid}>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">{st.displayName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{st.email}</p>
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{st.targetExam}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-xs font-semibold ${
                              st.role === 'admin' || st.hasProAccess
                                ? 'text-[#047857] dark:text-emerald-400'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {st.role === 'admin'
                              ? 'Teacher Admin'
                              : st.hasProAccess
                              ? st.planLabel || 'Paid Pro Active'
                              : 'Free Learner'}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          {st.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await setStudentProAccess(
                                  st.uid,
                                  !st.hasProAccess,
                                  !st.hasProAccess ? 'All-Access Pro Pass' : 'Free Learner'
                                );
                                await loadAdminRecords();
                                flash('Student access updated.');
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                            >
                              {st.hasProAccess ? 'Revoke Pro' : 'Grant Pro Access'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">Callback & Demo Inquiries</h2>
            {inquiries.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No inquiries yet.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {inq.name} · {inq.phone} · {inq.exam}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{inq.message || 'Requested demo class callback'}</p>
                    </div>
                    {inq.status === 'new' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await markInquiryContacted(inq.id);
                          await loadAdminRecords();
                          flash('Marked inquiry as contacted.');
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 bg-[#1D4ED8]/10 dark:bg-blue-500/20 hover:bg-[#1D4ED8]/15 dark:hover:bg-blue-500/30 rounded-lg"
                      >
                        Mark Contacted
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#047857] dark:text-emerald-400">Contacted</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: UPI & Payment Settings */}
      {tab === 'payments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleSavePaymentSettings(e)}
            className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Direct UPI Payment Setup</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Apna UPI ID yahan save karein. Jab students koi paid class, note ya test buy karenge, unhe aapka UPI QR code, Copy UPI ID, aur direct PhonePe / GPay / Paytm pay button dikhega.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="upi-id-input">
                Your UPI ID
              </label>
              <input
                id="upi-id-input"
                type="text"
                placeholder="e.g., yourname@okicici or 9876543210@ybl"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              {upiId.trim().length > 0 && !isValidUpiId(upiId) && (
                <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                  Format invalid — example: name@okhdfcbank, name@paytm, 9876543210@ybl
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="payee-name-input">
                  Payee / Academy Name
                </label>
                <input
                  id="payee-name-input"
                  type="text"
                  maxLength={80}
                  placeholder="Sankhya Academy"
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="wa-num-input">
                  WhatsApp Number (optional)
                </label>
                <input
                  id="wa-num-input"
                  type="tel"
                  maxLength={20}
                  placeholder="9876543210"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="pay-note-input">
                Payment Instructions for Students
              </label>
              <textarea
                id="pay-note-input"
                rows={3}
                maxLength={250}
                placeholder="Payment karne ke baad 12-digit UTR / Transaction ID enter karke submit karein."
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <button
              type="submit"
              disabled={savingPayment}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg"
            >
              {savingPayment && <Loader2 className="w-4 h-4 animate-spin" />}
              {savingPayment ? 'Saving...' : 'Save UPI Settings'}
            </button>
          </form>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Student Checkout Preview</h3>
            </div>

            {isValidUpiId(upiId) ? (
              <div className="p-5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col items-center text-center gap-3">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <QRCodeSVG
                    value={buildUpiPayUri({
                      upiId,
                      payeeName: payeeName || 'Sankhya Academy',
                      amount: 499,
                      planName: 'Paid Batch Sample',
                    })}
                    size={156}
                    level="M"
                  />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {payeeName || 'Sankhya Academy'}
                  </p>
                  <p className="text-xs font-mono text-[#047857] dark:text-emerald-400 mt-0.5">{upiId.trim()}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                    Sample QR shown for ₹499. Actual item amount automatically updates for every paid class, note, or test.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enter a valid UPI ID on the left to preview the live scannable QR code that students will see.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
