import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { BookOpen, Download, ExternalLink, Eye, FileText, Loader2, Lock, Printer, Search, Share2, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { STARTER_NOTES } from '../data/starterContent';
import { fetchMyUnlockedItems, fetchNoteContent } from '../lib/firestoreApi';
import { downloadNotePdfData, formatFileSize, sanitizePdfFileName } from '../lib/pdfStorage';
import {
  EXAM_OPTIONS,
  isItemPaid,
  type AccessMode,
  type ExamCategory,
  type NoteContent,
  type StudyNote,
} from '../types/models';

const PdfCanvasViewer = lazy(() =>
  import('./PdfCanvasViewer').then((m) => ({ default: m.PdfCanvasViewer }))
);

interface NotesViewProps {
  notes: StudyNote[];
  initialExam?: ExamCategory | 'All';
  onOpenUpgrade: (
    planName: string,
    amount: number,
    exam?: ExamCategory,
    item?: { type: 'note'; id: string }
  ) => void;
  usingStarterData: boolean;
}

export function NotesView({
  notes,
  initialExam = 'All',
  onOpenUpgrade,
  usingStarterData,
}: NotesViewProps) {
  const { user, hasProAccess, isAdmin } = useAuth();
  const [unlockedNoteIds, setUnlockedNoteIds] = useState<Set<string>>(new Set());
  const [examFilter, setExamFilter] = useState<ExamCategory | 'All'>(initialExam);
  const [accessFilter, setAccessFilter] = useState<AccessMode | 'all'>('all');
  const [search, setSearch] = useState('');
  const [activeNote, setActiveNote] = useState<StudyNote | null>(null);
  const [content, setContent] = useState<NoteContent | null>(null);
  const [loadingContent, setLoadingContent] = useState(false);

  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [pdfStatus, setPdfStatus] = useState('');

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  useEffect(() => {
    if (!user || !user.emailVerified || isAdmin || usingStarterData) {
      setUnlockedNoteIds(new Set());
      return;
    }
    let active = true;
    fetchMyUnlockedItems(user.uid)
      .then((ids) => {
        if (active) setUnlockedNoteIds(new Set(ids));
      })
      .catch(() => {
        if (active) setUnlockedNoteIds(new Set());
      });
    return () => {
      active = false;
    };
  }, [user, isAdmin, usingStarterData]);

  const isNoteUnlocked = (note: StudyNote): boolean => {
    if (!isItemPaid(note)) return true;
    return isAdmin || hasProAccess || unlockedNoteIds.has(note.id);
  };

  const openNotePayment = (note: StudyNote) => {
    onOpenUpgrade(note.title, note.price || 15, note.exam, {
      type: 'note',
      id: note.id,
    });
  };

  const resetPdfState = () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl(null);
    setPdfBytes(null);
    setPdfBase64(null);
    setShowPdfPreview(false);
    setPdfError('');
    setPdfStatus('');
  };

  const closeReader = () => {
    resetPdfState();
    setActiveNote(null);
    setContent(null);
  };

  const ensurePdfLoaded = async (): Promise<{
    bytes: Uint8Array;
    base64: string;
    url: string;
    blob: Blob;
  } | null> => {
    if (!activeNote || !content) return null;
    if (!isNoteUnlocked(activeNote)) {
      closeReader();
      openNotePayment(activeNote);
      return null;
    }
    if (pdfBytes && pdfBase64 && pdfUrl) {
      const buffer = pdfBytes.buffer.slice(pdfBytes.byteOffset, pdfBytes.byteOffset + pdfBytes.byteLength) as ArrayBuffer;
      return {
        bytes: pdfBytes,
        base64: pdfBase64,
        url: pdfUrl,
        blob: new Blob([buffer], { type: 'application/pdf' }),
      };
    }
    setLoadingPdf(true);
    setPdfError('');
    setPdfStatus('');
    try {
      const { bytes, base64 } = await downloadNotePdfData(
        activeNote.id,
        isItemPaid(activeNote) ? 'paid' : 'free',
        content.pdfChunkCount
      );
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      const blob = new Blob([buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setPdfBytes(bytes);
      setPdfBase64(base64);
      setPdfUrl(url);
      return { bytes, base64, url, blob };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('not found')) {
        setPdfError('PDF file database mein nahi mili. Teacher se dobara upload karne ko kahein.');
      } else if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
        closeReader();
        openNotePayment(activeNote);
      } else {
        setPdfError('Could not load the PDF file. Please check your internet connection and try again.');
      }
      return null;
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleTogglePreviewPdf = async () => {
    if (showPdfPreview) {
      setShowPdfPreview(false);
      return;
    }
    const loaded = await ensurePdfLoaded();
    if (loaded) setShowPdfPreview(true);
  };

  const saveViaCapacitorNative = async (
    base64: string,
    fileName: string,
    openShareSheet: boolean
  ): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) return false;

    const safeName = sanitizePdfFileName(
      fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`
    );
    let savedToDocs = false;
    let lastError = '';

    // 1. Try saving a permanent copy in Documents/SankhyaAcademy (visible in phone's Files app)
    try {
      await Filesystem.writeFile({
        path: `SankhyaAcademy/${safeName}`,
        data: base64,
        directory: Directory.Documents,
        recursive: true,
      });
      savedToDocs = true;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err || '');
    }

    // 2. Write to Cache (no storage permissions needed on Android 7-15) and open native Open/Save sheet
    try {
      const cached = await Filesystem.writeFile({
        path: safeName,
        data: base64,
        directory: Directory.Cache,
      });

      if (openShareSheet || !savedToDocs) {
        await Share.share({
          title: safeName,
          url: cached.uri,
          dialogTitle: 'Open or Save PDF',
        });
      }

      setPdfStatus(
        savedToDocs
          ? `PDF saved in Documents/SankhyaAcademy/${safeName}`
          : 'PDF opened — choose Save to Files, Drive, or PDF viewer.'
      );
      return true;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err || '');
      if (errMsg.toLowerCase().includes('cancel') || errMsg.toLowerCase().includes('abort')) {
        setPdfStatus(savedToDocs ? `PDF saved in Documents/SankhyaAcademy/${safeName}` : '');
        return true;
      }
      if (savedToDocs) {
        setPdfStatus(`PDF saved in Documents/SankhyaAcademy/${safeName}`);
        return true;
      }
      setPdfError(`APK PDF save error: ${errMsg || lastError || 'Unknown error'}`);
      return true;
    }
  };

  const handleDownloadPdf = async () => {
    const loaded = await ensurePdfLoaded();
    if (!loaded || !content) return;
    setPdfError('');
    setPdfStatus('');
    const rawName = content.pdfFileName || `${activeNote?.title || 'study-note'}.pdf`;
    const fileName = sanitizePdfFileName(rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`);

    // 1. Official Capacitor Android APK path (registered Filesystem + Share plugins)
    if (Capacitor.isNativePlatform()) {
      await saveViaCapacitorNative(loaded.base64, fileName, true);
      return;
    }

    // 2. Standard browser download (keep object URL alive for browser download manager)
    try {
      const anchor = document.createElement('a');
      anchor.href = loaded.url;
      anchor.download = fileName;
      anchor.rel = 'noopener';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      window.setTimeout(() => anchor.remove(), 1500);
      setPdfStatus('Download started! File Downloads folder mein save hogi.');
    } catch {
      setPdfError('Download failed. Tap "Open PDF" or "Save / Share" to save the file.');
    }
  };

  const handleShareSavePdf = async () => {
    const loaded = await ensurePdfLoaded();
    if (!loaded || !content) return;
    setPdfError('');
    setPdfStatus('');
    const rawName = content.pdfFileName || `${activeNote?.title || 'study-note'}.pdf`;
    const fileName = sanitizePdfFileName(rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`);

    if (Capacitor.isNativePlatform()) {
      await saveViaCapacitorNative(loaded.base64, fileName, true);
      return;
    }

    try {
      const file = new File([loaded.blob], fileName, { type: 'application/pdf' });
      if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({ files: [file], title: activeNote?.title || fileName });
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
    }
    await handleDownloadPdf();
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (examFilter !== 'All' && n.exam !== examFilter) return false;
      const paid = isItemPaid(n);
      if (accessFilter === 'paid' && !paid) return false;
      if (accessFilter === 'free' && paid) return false;
      if (term) {
        const hay = `${n.title} ${n.topic} ${n.subject} ${n.exam} ${n.summary}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [notes, examFilter, accessFilter, search]);

  const handleOpenNote = async (note: StudyNote) => {
    if (!isNoteUnlocked(note)) {
      openNotePayment(note);
      return;
    }
    resetPdfState();
    setActiveNote(note);
    setContent(null);
    setLoadingContent(true);
    try {
      if (usingStarterData) {
        const match = STARTER_NOTES.find((b) => b.meta.id === note.id);
        setContent(match ? { ...match.content } : null);
      } else {
        const data = await fetchNoteContent(note.id);
        setContent(data);
      }
    } catch {
      const match = STARTER_NOTES.find((b) => b.meta.id === note.id);
      setContent(match ? { ...match.content } : null);
    } finally {
      setLoadingContent(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Revision Library</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Study Notes & Formula Sheets
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            Concise bilingual notes, PDF handouts, exam shortcuts, and solved examples you can read or download anytime.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chapter or formula..."
            aria-label="Search study notes"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          {(['All', ...EXAM_OPTIONS] as const).map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setExamFilter(ex)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                examFilter === ex
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {ex}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          {(
            [
              { id: 'all', label: 'All Modes' },
              { id: 'free', label: 'Free' },
              { id: 'paid', label: 'Paid' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setAccessFilter(mode.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                accessFilter === mode.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">No study notes found</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Try changing your exam filter or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((note) => {
            const paid = isItemPaid(note);
            const isUnlocked = isNoteUnlocked(note);
            const displayPrice = note.price || 15;
            return (
              <article
                key={note.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">{note.exam}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{note.subject}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{note.language}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <span
                    className={
                      !paid
                        ? 'font-semibold text-[#047857] dark:text-emerald-400'
                        : 'font-semibold text-[#B45309] dark:text-amber-400'
                    }
                  >
                    {!paid ? 'Free' : `Paid · ₹${displayPrice}`}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">{note.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5 flex-1">{note.summary}</p>

                {paid && isAdmin && (
                  <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5 mb-3">
                    Students ke liye locked hai (₹{displayPrice} payment ke baad hi khulega). Teacher login se aapko direct access hai.
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {note.pages} pages · {note.readMins} min read
                  </span>
                  <div className="flex items-center gap-2">
                    {paid && isAdmin && (
                      <button
                        type="button"
                        onClick={() => openNotePayment(note)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#B45309] dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Test Pay
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleOpenNote(note)}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        isUnlocked
                          ? 'bg-[#1D4ED8] text-white hover:bg-[#0F2A56] dark:hover:bg-blue-500'
                          : 'bg-slate-900 dark:bg-amber-600 text-white hover:bg-[#B45309] dark:hover:bg-amber-500'
                      }`}
                    >
                      {isUnlocked ? (
                        <>
                          <BookOpen className="w-3.5 h-3.5" />
                          Read Notes
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Pay & Unlock (₹{displayPrice})
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Note Reader Modal */}
      {activeNote && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs p-4"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {activeNote.exam} · {activeNote.subject} · {activeNote.topic} · {activeNote.language}
                </p>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{activeNote.title}</h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={closeReader}
                  aria-label="Close note reader"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {loadingContent ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">Loading study notes...</p>
              ) : content ? (
                <div className="space-y-6">
                  {Boolean(content.pdfChunkCount && content.pdfChunkCount > 0) && (
                    <div className="border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-4 space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg bg-[#1D4ED8]/10 dark:bg-blue-500/20 text-[#1D4ED8] dark:text-blue-400 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {content.pdfFileName || 'Study Note.pdf'}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              PDF Document · {formatFileSize(content.pdfSizeBytes || 0)}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full">
                          <button
                            type="button"
                            disabled={loadingPdf}
                            onClick={() => void handleTogglePreviewPdf()}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                          >
                            {loadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
                            {showPdfPreview ? 'Hide Preview' : 'Preview PDF'}
                          </button>
                          <button
                            type="button"
                            disabled={loadingPdf}
                            onClick={() => void handleDownloadPdf()}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                          >
                            {loadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                            Download PDF
                          </button>
                          {(Capacitor.isNativePlatform() || (typeof navigator !== 'undefined' && typeof navigator.share === 'function')) && (
                            <button
                              type="button"
                              disabled={loadingPdf}
                              onClick={() => void handleShareSavePdf()}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#047857] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              Save / Share
                            </button>
                          )}
                          {pdfUrl && !Capacitor.isNativePlatform() && (
                            <a
                              href={pdfUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Open PDF
                            </a>
                          )}
                        </div>
                      </div>

                      {pdfStatus && (
                        <p className="text-xs font-medium text-[#047857] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2">
                          {pdfStatus}
                        </p>
                      )}

                      {pdfError && (
                        <p className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
                          {pdfError}
                        </p>
                      )}

                      {showPdfPreview && pdfBytes && (
                        <Suspense
                          fallback={
                            <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Loading PDF viewer...
                            </div>
                          }
                        >
                          <PdfCanvasViewer bytes={pdfBytes} fileName={content.pdfFileName || activeNote.title} />
                        </Suspense>
                      )}
                    </div>
                  )}

                  <pre className="whitespace-pre-wrap font-sans text-[15px] leading-7 text-slate-800 dark:text-slate-200 bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-5">
                    {content.bodyText}
                  </pre>

                  {content.downloadUrl && (
                    <a
                      href={content.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg"
                    >
                      Open External PDF Link
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">No note body added yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
