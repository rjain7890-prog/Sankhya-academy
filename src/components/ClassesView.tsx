import { Clock, ExternalLink, Lock, PlayCircle, Search, Video, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { STARTER_CLASSES } from '../data/starterContent';
import { fetchClassLink } from '../lib/firestoreApi';
import {
  EXAM_OPTIONS,
  type AccessMode,
  type ClassItem,
  type ClassLink,
  type ExamCategory,
} from '../types/models';

interface ClassesViewProps {
  classes: ClassItem[];
  initialExam?: ExamCategory | 'All';
  onOpenUpgrade: (planName: string, amount: number, exam?: ExamCategory) => void;
  usingStarterData: boolean;
}

export function ClassesView({
  classes,
  initialExam = 'All',
  onOpenUpgrade,
  usingStarterData,
}: ClassesViewProps) {
  const { hasProAccess, isAdmin } = useAuth();
  const [examFilter, setExamFilter] = useState<ExamCategory | 'All'>(initialExam);
  const [accessFilter, setAccessFilter] = useState<AccessMode | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);
  const [classLink, setClassLink] = useState<ClassLink | null>(null);
  const [loadingLink, setLoadingLink] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return classes.filter((item) => {
      if (examFilter !== 'All' && item.exam !== examFilter) return false;
      if (accessFilter !== 'all' && item.accessMode !== accessFilter) return false;
      if (term) {
        const hay = `${item.title} ${item.topic} ${item.subject} ${item.exam}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [classes, examFilter, accessFilter, search]);

  const handleOpenClass = async (item: ClassItem) => {
    const unlocked = item.accessMode === 'free' || hasProAccess || isAdmin;
    if (!unlocked) {
      onOpenUpgrade(item.title, item.price || 999, item.exam);
      return;
    }
    setSelectedClass(item);
    setClassLink(null);
    setLoadingLink(true);
    try {
      if (usingStarterData) {
        const match = STARTER_CLASSES.find((b) => b.meta.id === item.id);
        setClassLink(match ? { ...match.link } : null);
      } else {
        const link = await fetchClassLink(item.id);
        setClassLink(link);
      }
    } catch {
      const match = STARTER_CLASSES.find((b) => b.meta.id === item.id);
      setClassLink(match ? { ...match.link } : null);
    } finally {
      setLoadingLink(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Online Classroom</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Live & Recorded Classes
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            Filter by exam or switch between Free demo classes and full Paid batches.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topic or exam..."
            aria-label="Search classes"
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
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">No classes match your filter</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Try switching to "All" exams or clearing your search term.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const isUnlocked = item.accessMode === 'free' || hasProAccess || isAdmin;
            return (
              <article
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-2 text-xs mb-2">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">{item.exam}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{item.subject}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <span
                    className={
                      item.accessMode === 'free'
                        ? 'font-semibold text-[#047857] dark:text-emerald-400'
                        : 'font-semibold text-[#B45309] dark:text-amber-400'
                    }
                  >
                    {item.accessMode === 'free' ? 'Free' : `Paid · ₹${item.price}`}
                  </span>
                </div>

                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2 leading-snug">
                  {item.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5 flex-1">
                  {item.description}
                </p>

                <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-slate-800 mb-4">
                  <div className="flex items-center gap-2">
                    {item.classType === 'live' ? (
                      <Video className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                    ) : (
                      <PlayCircle className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                    )}
                    <span>{item.classType === 'live' ? 'Live Class' : 'Recorded Lecture'} · {item.scheduleText}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                    <span className="font-mono tabular-nums">{item.durationMins} mins</span>
                    <span aria-hidden="true">·</span>
                    <span>Topic: {item.topic}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleOpenClass(item)}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors ${
                    isUnlocked
                      ? 'bg-[#1D4ED8] text-white hover:bg-[#0F2A56] dark:hover:bg-blue-500'
                      : 'bg-slate-900 dark:bg-amber-600 text-white hover:bg-[#B45309] dark:hover:bg-amber-500'
                  }`}
                >
                  {!isUnlocked && <Lock className="w-3.5 h-3.5" />}
                  {isUnlocked
                    ? item.classType === 'live'
                      ? 'Open Live Classroom'
                      : 'Watch Recorded Class'
                    : `Unlock Paid Batch (₹${item.price})`}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Class Room Modal */}
      {selectedClass && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs p-4"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xl w-full p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {selectedClass.exam} · {selectedClass.subject} · {selectedClass.classType === 'live' ? 'Live' : 'Recorded'}
                </p>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{selectedClass.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClass(null)}
                aria-label="Close class dialog"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{selectedClass.description}</p>

            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Schedule</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{selectedClass.scheduleText}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Duration</span>
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {selectedClass.durationMins} minutes
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Topic</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{selectedClass.topic}</span>
              </div>
            </div>

            {loadingLink ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-2">Loading classroom links...</p>
            ) : (
              <div className="flex flex-wrap gap-3">
                {classLink?.meetingUrl && (
                  <a
                    href={classLink.meetingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg transition-colors"
                  >
                    Join Live Session
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                {classLink?.recordingUrl && (
                  <a
                    href={classLink.recordingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    Watch Recording
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                {!classLink?.meetingUrl && !classLink?.recordingUrl && (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    The teacher has not attached a meeting or recording URL for this session yet.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
