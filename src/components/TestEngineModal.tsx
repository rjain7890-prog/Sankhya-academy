import { CheckCircle2, Clock, Flag, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { saveTestAttempt } from '../lib/firestoreApi';
import type { MockTest, TestQuestion } from '../types/models';

interface TestEngineModalProps {
  test: MockTest;
  questions: TestQuestion[];
  onClose: () => void;
  onAttemptSaved?: () => void;
}

function formatTimer(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TestEngineModal({
  test,
  questions,
  onClose,
  onAttemptSaved,
}: TestEngineModalProps) {
  const { user, profile } = useAuth();
  const initialSeconds = Math.max(60, test.durationMins * 60);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [submitted, setSubmitted] = useState(false);
  const [savingResult, setSavingResult] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const result = useMemo(() => {
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    let rawScore = 0;

    for (const q of questions) {
      const picked = answers[q.id];
      if (picked === undefined) {
        skippedCount += 1;
      } else if (picked === q.correctIndex) {
        correctCount += 1;
        rawScore += Number(q.marks) || 1;
      } else {
        wrongCount += 1;
        rawScore -= Number(test.negativeMark) || 0;
      }
    }

    const attempted = correctCount + wrongCount;
    const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
    const timeTakenSecs = Math.max(1, initialSeconds - secondsLeft);
    return {
      score: Number(rawScore.toFixed(2)),
      correctCount,
      wrongCount,
      skippedCount,
      accuracy,
      timeTakenSecs,
    };
  }, [answers, initialSeconds, questions, secondsLeft, test.negativeMark]);

  const handleSubmitTest = useCallback(async () => {
    if (submitted) return;
    setSubmitted(true);
    if (!user) {
      setSaveMessage('Sign in with Google next time to save your test scores to your dashboard.');
      return;
    }
    setSavingResult(true);
    try {
      await saveTestAttempt({
        userId: user.uid,
        userName: profile?.displayName || user.displayName || 'Student',
        testId: test.id,
        testTitle: test.title,
        exam: test.exam,
        subject: test.subject,
        score: result.score,
        totalMarks: test.totalMarks,
        correctCount: result.correctCount,
        wrongCount: result.wrongCount,
        skippedCount: result.skippedCount,
        accuracy: result.accuracy,
        timeTakenSecs: result.timeTakenSecs,
      });
      setSaveMessage('Result saved to your student dashboard.');
      onAttemptSaved?.();
    } catch {
      setSaveMessage('Could not save result to cloud, but you can review all solutions below.');
    } finally {
      setSavingResult(false);
    }
  }, [onAttemptSaved, profile?.displayName, result, submitted, test, user]);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submitted, handleSubmitTest]);

  const currentQ = questions[currentIndex];
  const isLowTime = secondsLeft < 60 && !submitted;

  const chartData = [
    { name: 'Correct', value: result.correctCount, color: '#047857' },
    { name: 'Wrong', value: result.wrongCount, color: '#DC2626' },
    { name: 'Skipped', value: result.skippedCount, color: '#94A3B8' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Online test: ${test.title}`}
      className="fixed inset-0 z-50 bg-[#F8FAFC] flex flex-col overflow-hidden"
    >
      {/* Top Exam Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">{test.title}</h2>
          <p className="text-xs text-slate-500 truncate">
            {test.exam} · {test.subject} · Negative marking -{test.negativeMark}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!submitted && (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono tabular-nums text-sm font-semibold ${
                isLowTime
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-slate-200 bg-slate-50 text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatTimer(secondsLeft)}
            </div>
          )}
          {!submitted ? (
            <button
              type="button"
              onClick={() => void handleSubmitTest()}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] rounded-lg transition-colors whitespace-nowrap"
            >
              Submit Test
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2A56] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              Exit Review
            </button>
          )}
        </div>
      </header>

      {/* Body */}
      {!submitted && currentQ ? (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Question Panel */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-6">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <span className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  +{currentQ.marks} marks · -{test.negativeMark} wrong
                </span>
              </div>

              <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
                {currentQ.prompt}
              </p>

              <div className="space-y-3">
                {currentQ.options.map((opt, idx) => {
                  const selected = answers[currentQ.id] === idx;
                  const letter = ['A', 'B', 'C', 'D'][idx];
                  return (
                    <button
                      key={`${currentQ.id}-${idx}`}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQ.id]: idx,
                        }))
                      }
                      className={`w-full text-left flex items-center gap-3 p-4 rounded-lg border transition-colors ${
                        selected
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#0F2A56]'
                          : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm sm:text-base">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMarked((prev) => ({
                        ...prev,
                        [currentQ.id]: !prev[currentQ.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                      marked[currentQ.id]
                        ? 'border-amber-300 bg-amber-50 text-[#B45309]'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {marked[currentQ.id] ? 'Marked for Review' : 'Mark for Review'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[currentQ.id];
                        return copy;
                      })
                    }
                    className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Clear Response
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors"
                  >
                    Previous
                  </button>
                  {currentIndex < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0F2A56] hover:bg-[#1D4ED8] rounded-lg transition-colors"
                    >
                      Save & Next
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleSubmitTest()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#047857] hover:bg-emerald-800 rounded-lg transition-colors"
                    >
                      Finish & Submit
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Question Palette */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Question Palette</h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Quit Test
                </button>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = answers[q.id] !== undefined;
                  const isMarked = Boolean(marked[q.id]);
                  const isCurrent = idx === currentIndex;
                  let cls = 'bg-slate-100 text-slate-700 border-slate-200';
                  if (isMarked) cls = 'bg-amber-50 text-[#B45309] border-amber-300';
                  else if (isAnswered) cls = 'bg-emerald-50 text-[#047857] border-emerald-300';

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-10 rounded-lg border font-mono tabular-nums text-xs font-semibold transition-all ${cls} ${
                        isCurrent ? 'ring-2 ring-[#1D4ED8] ring-offset-1' : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Answered</span>
                  <span className="font-mono tabular-nums font-semibold text-[#047857]">
                    {Object.keys(answers).length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Marked for review</span>
                  <span className="font-mono tabular-nums font-semibold text-[#B45309]">
                    {Object.values(marked).filter(Boolean).length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Unanswered</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-700">
                    {questions.length - Object.keys(answers).length}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        /* Results & Solutions Review */
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-medium text-[#047857] mb-1">Test Completed</p>
                  <h3 className="text-2xl font-bold text-slate-900">Your Performance Summary</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {savingResult ? 'Saving result...' : saveMessage}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">Final Score</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0F2A56]">
                    {result.score} / {test.totalMarks}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 mb-6">
                <div className="p-4">
                  <p className="text-xs text-slate-500">Correct</p>
                  <p className="font-mono tabular-nums text-xl font-semibold text-[#047857]">
                    {result.correctCount}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-slate-500">Wrong</p>
                  <p className="font-mono tabular-nums text-xl font-semibold text-red-700">
                    {result.wrongCount}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-slate-500">Accuracy</p>
                  <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                    {result.accuracy}%
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-slate-500">Time Taken</p>
                  <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                    {formatTimer(result.timeTakenSecs)}
                  </p>
                </div>
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
                      {chartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Step-by-step solutions */}
            <div className="space-y-4">
              <h4 className="text-lg font-bold text-slate-900">Solutions & Explanations</h4>
              {questions.map((q, idx) => {
                const picked = answers[q.id];
                const isCorrect = picked === q.correctIndex;
                const isSkipped = picked === undefined;
                return (
                  <div
                    key={q.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono tabular-nums font-semibold text-slate-700">
                        Q{idx + 1}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isSkipped
                            ? 'text-slate-500'
                            : isCorrect
                            ? 'text-[#047857]'
                            : 'text-red-700'
                        }`}
                      >
                        {isSkipped ? (
                          'Skipped'
                        ) : isCorrect ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" /> Incorrect
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-sm sm:text-base font-medium text-slate-900">{q.prompt}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                      {q.options.map((opt, optIdx) => {
                        const rightOpt = optIdx === q.correctIndex;
                        const pickedWrong = optIdx === picked && !rightOpt;
                        return (
                          <div
                            key={`${q.id}-rev-${optIdx}`}
                            className={`px-3 py-2 rounded-lg border ${
                              rightOpt
                                ? 'border-emerald-300 bg-emerald-50 text-[#047857] font-medium'
                                : pickedWrong
                                ? 'border-red-300 bg-red-50 text-red-700'
                                : 'border-slate-200 text-slate-600'
                            }`}
                          >
                            {['A', 'B', 'C', 'D'][optIdx]}. {opt}
                          </div>
                        );
                      })}
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                      <strong className="text-slate-900">Solution: </strong>
                      {q.explanation}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
