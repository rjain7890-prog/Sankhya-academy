import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { ClassesView } from './components/ClassesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { NotesView } from './components/NotesView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StudentDashboard } from './components/StudentDashboard';
import { TeacherPanel } from './components/TeacherPanel';
import { TestsView } from './components/TestsView';
import { UpgradeModal } from './components/UpgradeModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import {
  STARTER_CLASSES,
  STARTER_NOTES,
  STARTER_TESTS,
} from './data/starterContent';
import { fetchClasses, fetchNotes, fetchTests } from './lib/firestoreApi';
import type {
  AppRoute,
  ClassItem,
  EnrollmentItemType,
  ExamCategory,
  MockTest,
  StudyNote,
} from './types/models';

const FALLBACK_CLASSES: ClassItem[] = STARTER_CLASSES.map((b) => ({
  ...b.meta,
  createdBy: 'starter',
}));

const FALLBACK_NOTES: StudyNote[] = STARTER_NOTES.map((b) => ({
  ...b.meta,
  createdBy: 'starter',
}));

const FALLBACK_TESTS: MockTest[] = STARTER_TESTS.map((b) => ({
  ...b.meta,
  createdBy: 'starter',
}));

function AppShell() {
  const {
    user,
    authReady,
    isAdmin,
    emailNeedsVerification,
    authError,
    clearAuthError,
    openAuthModal,
    resendVerificationEmail,
    reloadUserStatus,
  } = useAuth();
  const [route, setRoute] = useState<AppRoute>('home');
  const [examFilter, setExamFilter] = useState<ExamCategory | 'All'>('All');
  const [verifyMsg, setVerifyMsg] = useState('');

  const [classes, setClasses] = useState<ClassItem[]>(FALLBACK_CLASSES);
  const [notes, setNotes] = useState<StudyNote[]>(FALLBACK_NOTES);
  const [tests, setTests] = useState<MockTest[]>(FALLBACK_TESTS);
  const [usingStarterData, setUsingStarterData] = useState(true);
  const [attemptRefreshKey, setAttemptRefreshKey] = useState(0);

  const [upgradeModal, setUpgradeModal] = useState<{
    planName: string;
    amount: number;
    exam?: ExamCategory;
    itemType?: EnrollmentItemType;
    itemId?: string;
  } | null>(null);

  const loadCatalog = useCallback(async () => {
    try {
      const [cls, nts, tst] = await Promise.all([
        fetchClasses(),
        fetchNotes(),
        fetchTests(),
      ]);
      const hasLiveDocs = cls.length > 0 || nts.length > 0 || tst.length > 0;
      if (hasLiveDocs) {
        setClasses(cls);
        setNotes(nts);
        setTests(tst);
        setUsingStarterData(false);
      } else {
        setClasses(FALLBACK_CLASSES);
        setNotes(FALLBACK_NOTES);
        setTests(FALLBACK_TESTS);
        setUsingStarterData(true);
      }
    } catch {
      setClasses(FALLBACK_CLASSES);
      setNotes(FALLBACK_NOTES);
      setTests(FALLBACK_TESTS);
      setUsingStarterData(true);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const handleNavigate = (nextRoute: AppRoute, exam?: ExamCategory | 'All') => {
    if (exam) setExamFilter(exam);
    else if (nextRoute === 'home') setExamFilter('All');
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1220] text-[#0F172A] dark:text-slate-100 transition-colors">
      <Navbar route={route} onNavigate={(r) => handleNavigate(r, 'All')} />

      {emailNeedsVerification && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 w-full">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg">
            <span>
              Please verify your email (<strong>{user?.email}</strong>) to save test scores, enroll in batches, and access account features.
              {verifyMsg ? ` ${verifyMsg}` : ''}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await resendVerificationEmail();
                    setVerifyMsg('Verification email sent again.');
                  } catch {
                    setVerifyMsg('Please wait a moment before resending.');
                  }
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 rounded-md hover:bg-amber-100 dark:hover:bg-slate-700"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await reloadUserStatus();
                  setVerifyMsg(ok ? 'Verified!' : 'Not verified yet — check inbox/spam.');
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2A56] dark:bg-blue-600 rounded-md hover:bg-[#1D4ED8] dark:hover:bg-blue-500"
              >
                I Verified — Refresh
              </button>
            </div>
          </div>
        </div>
      )}

      {authError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 w-full">
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="text-xs font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {route === 'home' && (
          <HomeView
            classes={classes}
            notes={notes}
            tests={tests}
            onNavigate={handleNavigate}
            onOpenClass={(cls) => handleNavigate('classes', cls.exam)}
            onOpenNote={(note) => handleNavigate('notes', note.exam)}
            onOpenTest={(t) => handleNavigate('tests', t.exam)}
            onOpenUpgrade={(planName, amount, exam) =>
              setUpgradeModal({ planName, amount, exam })
            }
          />
        )}

        {route === 'classes' && (
          <ClassesView
            key={`classes-${examFilter}`}
            classes={classes}
            initialExam={examFilter}
            usingStarterData={usingStarterData}
            onOpenUpgrade={(planName, amount, exam) =>
              setUpgradeModal({ planName, amount, exam })
            }
          />
        )}

        {route === 'notes' && (
          <NotesView
            key={`notes-${examFilter}`}
            notes={notes}
            initialExam={examFilter}
            usingStarterData={usingStarterData}
            onOpenUpgrade={(planName, amount, exam, item) =>
              setUpgradeModal({
                planName,
                amount,
                exam,
                itemType: item?.type,
                itemId: item?.id,
              })
            }
          />
        )}

        {route === 'tests' && (
          <TestsView
            key={`tests-${examFilter}`}
            tests={tests}
            initialExam={examFilter}
            usingStarterData={usingStarterData}
            onAttemptSaved={() => setAttemptRefreshKey((k) => k + 1)}
            onOpenUpgrade={(planName, amount, exam) =>
              setUpgradeModal({ planName, amount, exam })
            }
          />
        )}

        {route === 'dashboard' && (
          <>
            {!authReady ? (
              <div className="max-w-7xl mx-auto px-4 py-16 text-sm text-slate-500 dark:text-slate-400">
                Loading account...
              </div>
            ) : !user ? (
              <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Sign in to your account</h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Students can track mock test scores and unlock paid batches. Teachers can sign in to publish live classes, notes, and tests.
                </p>
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
                >
                  Sign In / Create Account
                </button>
              </div>
            ) : isAdmin ? (
              <TeacherPanel
                classes={classes}
                notes={notes}
                tests={tests}
                usingStarterData={usingStarterData}
                onRefreshCatalog={loadCatalog}
              />
            ) : (
              <StudentDashboard
                onNavigate={handleNavigate}
                attemptRefreshKey={attemptRefreshKey}
                onOpenUpgrade={(planName, amount) =>
                  setUpgradeModal({ planName, amount })
                }
              />
            )}
          </>
        )}
      </main>

      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-auto transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Sankhya Academy logo"
              className="w-9 h-9 rounded-lg object-cover shrink-0"
            />
            <div>
              <p className="font-display text-base font-bold text-[#0B2C59] dark:text-slate-100">Sankhya Academy</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Maths & Reasoning coaching for UPSC CDS, NDA, SSC, Banking & Railway exams.
              </p>
            </div>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-300">
            <button type="button" onClick={() => handleNavigate('home')} className="hover:text-slate-900 dark:hover:text-white">
              Home
            </button>
            <button type="button" onClick={() => handleNavigate('classes')} className="hover:text-slate-900 dark:hover:text-white">
              Classes
            </button>
            <button type="button" onClick={() => handleNavigate('notes')} className="hover:text-slate-900 dark:hover:text-white">
              Notes
            </button>
            <button type="button" onClick={() => handleNavigate('tests')} className="hover:text-slate-900 dark:hover:text-white">
              Tests
            </button>
            <button type="button" onClick={() => handleNavigate('dashboard')} className="hover:text-slate-900 dark:hover:text-white">
              Dashboard
            </button>
          </nav>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            © {new Date().getFullYear()} Sankhya Academy
          </p>
        </div>
      </footer>

      <OfflineIndicator />
      <AuthModal />

      {upgradeModal && (
        <UpgradeModal
          planName={upgradeModal.planName}
          amount={upgradeModal.amount}
          defaultExam={upgradeModal.exam}
          itemType={upgradeModal.itemType}
          itemId={upgradeModal.itemId}
          onClose={() => setUpgradeModal(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
