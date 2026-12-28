import { ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  fetchMyEnrollments,
  fetchMyTestAttempts,
  updateMyProfile,
} from '../lib/firestoreApi';
import {
  TARGET_EXAM_OPTIONS,
  type AppRoute,
  type Enrollment,
  type TargetExam,
  type TestAttempt,
} from '../types/models';

interface StudentDashboardProps {
  onNavigate: (route: AppRoute) => void;
  onOpenUpgrade: (planName: string, amount: number) => void;
  attemptRefreshKey: number;
}

export function StudentDashboard({
  onNavigate,
  onOpenUpgrade,
  attemptRefreshKey,
}: StudentDashboardProps) {
  const { user, profile, hasProAccess, refreshProfile } = useAuth();
  const { isDark } = useTheme();
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [targetExam, setTargetExam] = useState<TargetExam>(profile?.targetExam || 'All');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setPhone(profile?.phone || '');
    setTargetExam(profile?.targetExam || 'All');
  }, [profile, user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([fetchMyTestAttempts(user.uid), fetchMyEnrollments(user.uid)])
      .then(([att, enr]) => {
        if (cancelled) return;
        setAttempts(att);
        setEnrollments(enr);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, attemptRefreshKey]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileMsg('');
    try {
      await updateMyProfile(user.uid, { displayName, targetExam, phone });
      await refreshProfile();
      setProfileMsg('Profile saved.');
    } catch {
      setProfileMsg('Could not save profile right now.');
    } finally {
      setSavingProfile(false);
    }
  };

  const avgAccuracy =
    attempts.length > 0
      ? Math.round(attempts.reduce((s, a) => s + a.accuracy, 0) / attempts.length)
      : 0;

  const chartData = attempts
    .slice()
    .reverse()
    .map((a, idx) => ({
      label: `#${idx + 1}`,
      accuracy: a.accuracy,
      score: a.score,
    }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Student Dashboard</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome, {profile?.displayName || user?.displayName || 'Student'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Plan: <span className={hasProAccess ? 'font-semibold text-[#047857] dark:text-emerald-400' : 'font-semibold text-slate-900 dark:text-slate-100'}>
              {hasProAccess ? profile?.planLabel || 'Pro Access Active' : 'Free Learner'}
            </span> · Target Exam: {profile?.targetExam || 'All'}
          </p>
        </div>
        {!hasProAccess && (
          <button
            type="button"
            onClick={() => onOpenUpgrade('All-Access Pro Pass', 1499)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowUpRight className="w-4 h-4" />
            Upgrade to Paid Pro Pass
          </button>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Tests Completed</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {attempts.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Average Accuracy</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#047857] dark:text-emerald-400">
            {avgAccuracy}%
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Enrollment Requests</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {enrollments.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Test History & Chart */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Mock Test Score History</h2>
              <button
                type="button"
                onClick={() => onNavigate('tests')}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
              >
                Attempt another test
              </button>
            </div>

            {loading ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6">Loading your test records...</p>
            ) : attempts.length === 0 ? (
              <div className="py-8 text-center bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">No tests attempted yet</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  Take a free Maths or Reasoning speed test to track accuracy here.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('tests')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg"
                >
                  Open Mock Tests
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {chartData.length >= 2 && (
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }} />
                        <Tooltip
                          contentStyle={
                            isDark
                              ? { backgroundColor: '#0F172A', borderColor: '#334155', color: '#F1F5F9', borderRadius: 8 }
                              : { borderRadius: 8 }
                          }
                        />
                        <Line
                          type="monotone"
                          dataKey="accuracy"
                          name="Accuracy %"
                          stroke={isDark ? '#60A5FA' : '#1D4ED8'}
                          strokeWidth={2}
                          dot={{ r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 pr-4 font-medium">Test</th>
                        <th className="py-2.5 px-3 font-medium">Exam</th>
                        <th className="py-2.5 px-3 font-medium text-right">Score</th>
                        <th className="py-2.5 pl-3 font-medium text-right">Accuracy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {attempts.map((a) => (
                        <tr key={a.id}>
                          <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">{a.testTitle}</td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{a.exam}</td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                            {a.score} / {a.totalMarks}
                          </td>
                          <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-[#047857] dark:text-emerald-400">
                            {a.accuracy}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">Batch Enrollment Requests</h2>
            {enrollments.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No paid enrollment requests submitted yet. You can continue using all free classes, notes, and mock tests anytime.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {enrollments.map((enr) => (
                  <div key={enr.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{enr.planName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {enr.exam} · ₹{enr.amount} {enr.paymentRef ? `· Ref: ${enr.paymentRef}` : ''}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        enr.status === 'approved'
                          ? 'text-[#047857] dark:text-emerald-400'
                          : enr.status === 'rejected'
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-[#B45309] dark:text-amber-400'
                      }`}
                    >
                      {enr.status === 'approved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {enr.status === 'approved'
                        ? 'Approved'
                        : enr.status === 'rejected'
                        ? 'Rejected'
                        : 'Pending Teacher Approval'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Profile Settings */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">Your Profile</h2>
          <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label htmlFor="prof-exam" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Exam
              </label>
              <select
                id="prof-exam"
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value as TargetExam)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                {TARGET_EXAM_OPTIONS.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Mobile Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            {profileMsg && <p className="text-xs font-medium text-[#047857] dark:text-emerald-400">{profileMsg}</p>}
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F2A56] dark:bg-blue-600 hover:bg-[#1D4ED8] dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
