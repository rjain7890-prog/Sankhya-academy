import { Clock, Lock, Play, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { STARTER_TESTS } from '../data/starterContent';
import { fetchTestPaper } from '../lib/firestoreApi';
import {
  EXAM_OPTIONS,
  type AccessMode,
  type ExamCategory,
  type MockTest,
  type TestQuestion,
} from '../types/models';
import { TestEngineModal } from './TestEngineModal';

interface TestsViewProps {
  tests: MockTest[];
  initialExam?: ExamCategory | 'All';
  onOpenUpgrade: (planName: string, amount: number, exam?: ExamCategory) => void;
  onAttemptSaved?: () => void;
  usingStarterData: boolean;
}

export function TestsView({
  tests,
  initialExam = 'All',
  onOpenUpgrade,
  onAttemptSaved,
  usingStarterData,
}: TestsViewProps) {
  const { hasProAccess, isAdmin } = useAuth();
  const [examFilter, setExamFilter] = useState<ExamCategory | 'All'>(initialExam);
  const [accessFilter, setAccessFilter] = useState<AccessMode | 'all'>('all');
  const [search, setSearch] = useState('');
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<TestQuestion[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tests.filter((t) => {
      if (examFilter !== 'All' && t.exam !== examFilter) return false;
      if (accessFilter !== 'all' && t.accessMode !== accessFilter) return false;
      if (term) {
        const hay = `${t.title} ${t.subject} ${t.exam} ${t.description}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [tests, examFilter, accessFilter, search]);

  const handleStartTest = async (test: MockTest) => {
    const isUnlocked = test.accessMode === 'free' || hasProAccess || isAdmin;
    if (!isUnlocked) {
      onOpenUpgrade(test.title, test.price || 199, test.exam);
      return;
    }

    setLoadingId(test.id);
    try {
      let qs: TestQuestion[] = [];
      if (usingStarterData) {
        const found = STARTER_TESTS.find((b) => b.meta.id === test.id);
        qs = found ? found.paper.questions : [];
      } else {
        const paper = await fetchTestPaper(test.id);
        qs = paper?.questions || [];
      }
      if (qs.length === 0) {
        const fallback = STARTER_TESTS.find((b) => b.meta.id === test.id);
        qs = fallback ? fallback.paper.questions : [];
      }
      if (qs.length > 0) {
        setActiveQuestions(qs);
        setActiveTest(test);
      }
    } catch {
      const fallback = STARTER_TESTS.find((b) => b.meta.id === test.id);
      if (fallback) {
        setActiveQuestions(fallback.paper.questions);
        setActiveTest(test);
      }
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Online Test Series</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Mock Tests & Speed Drills
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            Exam-pattern interface with countdown timer, negative marking, instant score card, and full step-by-step solutions.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search test name or exam..."
            aria-label="Search mock tests"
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
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">No mock tests match your filter</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Switch to "All" exams or clear the search box.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((test) => {
            const isUnlocked = test.accessMode === 'free' || hasProAccess || isAdmin;
            return (
              <article
                key={test.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-2 text-xs mb-2">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">{test.exam}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{test.subject}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <span
                    className={
                      test.accessMode === 'free'
                        ? 'font-semibold text-[#047857] dark:text-emerald-400'
                        : 'font-semibold text-[#B45309] dark:text-amber-400'
                    }
                  >
                    {test.accessMode === 'free' ? 'Free' : `Paid · ₹${test.price}`}
                  </span>
                </div>

                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2 leading-snug">
                  {test.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5 flex-1">
                  {test.description}
                </p>

                <div className="grid grid-cols-3 gap-2 py-3 px-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-center mb-4">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Questions</p>
                    <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {test.questionCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Marks</p>
                    <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {test.totalMarks}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Time</p>
                    <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {test.durationMins}m
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4">
                  <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>Negative marking: -{test.negativeMark} per wrong answer</span>
                </div>

                <button
                  type="button"
                  disabled={loadingId === test.id}
                  onClick={() => void handleStartTest(test)}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 ${
                    isUnlocked
                      ? 'bg-[#1D4ED8] text-white hover:bg-[#0F2A56] dark:hover:bg-blue-500'
                      : 'bg-slate-900 dark:bg-amber-600 text-white hover:bg-[#B45309] dark:hover:bg-amber-500'
                  }`}
                >
                  {isUnlocked ? (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      {loadingId === test.id ? 'Loading...' : 'Start Online Test'}
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      Unlock Test (₹{test.price})
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {activeTest && activeQuestions.length > 0 && (
        <TestEngineModal
          test={activeTest}
          questions={activeQuestions}
          onClose={() => {
            setActiveTest(null);
            setActiveQuestions([]);
          }}
          onAttemptSaved={onAttemptSaved}
        />
      )}
    </div>
  );
}
