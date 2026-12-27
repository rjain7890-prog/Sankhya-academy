import { BookOpen, ExternalLink, Lock, Printer, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { STARTER_NOTES } from '../data/starterContent';
import { fetchNoteContent } from '../lib/firestoreApi';
import {
  EXAM_OPTIONS,
  type AccessMode,
  type ExamCategory,
  type NoteContent,
  type StudyNote,
} from '../types/models';

interface NotesViewProps {
  notes: StudyNote[];
  initialExam?: ExamCategory | 'All';
  onOpenUpgrade: (planName: string, amount: number, exam?: ExamCategory) => void;
  usingStarterData: boolean;
}

export function NotesView({
  notes,
  initialExam = 'All',
  onOpenUpgrade,
  usingStarterData,
}: NotesViewProps) {
  const { hasProAccess, isAdmin } = useAuth();
  const [examFilter, setExamFilter] = useState<ExamCategory | 'All'>(initialExam);
  const [accessFilter, setAccessFilter] = useState<AccessMode | 'all'>('all');
  const [search, setSearch] = useState('');
  const [activeNote, setActiveNote] = useState<StudyNote | null>(null);
  const [content, setContent] = useState<NoteContent | null>(null);
  const [loadingContent, setLoadingContent] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (examFilter !== 'All' && n.exam !== examFilter) return false;
      if (accessFilter !== 'all' && n.accessMode !== accessFilter) return false;
      if (term) {
        const hay = `${n.title} ${n.topic} ${n.subject} ${n.exam} ${n.summary}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [notes, examFilter, accessFilter, search]);

  const handleOpenNote = async (note: StudyNote) => {
    const unlocked = note.accessMode === 'free' || hasProAccess || isAdmin;
    if (!unlocked) {
      onOpenUpgrade(note.title, note.price || 399, note.exam);
      return;
    }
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">Revision Library</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Study Notes & Formula Sheets
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Concise bilingual notes, exam shortcuts, and solved examples you can read or print anytime.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chapter or formula..."
            aria-label="Search study notes"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(['All', ...EXAM_OPTIONS] as const).map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setExamFilter(ex)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                examFilter === ex
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {ex}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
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
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No study notes found</p>
          <p className="text-xs text-slate-500 mt-1">Try changing your exam filter or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((note) => {
            const isUnlocked = note.accessMode === 'free' || hasProAccess || isAdmin;
            return (
              <article
                key={note.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center gap-2 text-xs mb-2">
                  <span className="text-slate-600 font-medium">{note.exam}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-slate-500">{note.subject}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-slate-500">{note.language}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span
                    className={
                      note.accessMode === 'free'
                        ? 'font-semibold text-[#047857]'
                        : 'font-semibold text-[#B45309]'
                    }
                  >
                    {note.accessMode === 'free' ? 'Free' : `Paid · ₹${note.price}`}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-900 mb-2">{note.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">{note.summary}</p>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 gap-4">
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {note.pages} pages · {note.readMins} min read
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleOpenNote(note)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isUnlocked
                        ? 'bg-[#1D4ED8] text-white hover:bg-[#0F2A56]'
                        : 'bg-slate-900 text-white hover:bg-[#B45309]'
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
                        Unlock (₹{note.price})
                      </>
                    )}
                  </button>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500 mb-1">
                  {activeNote.exam} · {activeNote.subject} · {activeNote.topic} · {activeNote.language}
                </p>
                <h2 className="text-xl font-bold text-slate-900">{activeNote.title}</h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNote(null)}
                  aria-label="Close note reader"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {loadingContent ? (
                <p className="text-sm text-slate-500">Loading study notes...</p>
              ) : content ? (
                <div className="space-y-6">
                  <pre className="whitespace-pre-wrap font-sans text-[15px] leading-7 text-slate-800 bg-[#F8FAFC] border border-slate-200 rounded-lg p-5">
                    {content.bodyText}
                  </pre>
                  {content.downloadUrl && (
                    <a
                      href={content.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] rounded-lg"
                    >
                      Open Attached PDF
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No note body added yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
