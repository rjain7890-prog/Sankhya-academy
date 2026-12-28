import { ArrowRight, CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  DEFENSE_IMAGE,
  HERO_IMAGE,
  MENTOR_IMAGE,
  PRICING_PLANS,
  SSC_BANKING_IMAGE,
} from '../data/starterContent';
import { submitInquiry } from '../lib/firestoreApi';
import {
  EXAM_OPTIONS,
  type AppRoute,
  type ClassItem,
  type ExamCategory,
  type MockTest,
  type StudyNote,
} from '../types/models';
import { ImageWithFallback } from './ImageWithFallback';

interface HomeViewProps {
  classes: ClassItem[];
  notes: StudyNote[];
  tests: MockTest[];
  onNavigate: (route: AppRoute, examFilter?: ExamCategory | 'All') => void;
  onOpenClass: (item: ClassItem) => void;
  onOpenNote: (item: StudyNote) => void;
  onOpenTest: (item: MockTest) => void;
  onOpenUpgrade: (planName: string, amount: number, exam?: ExamCategory) => void;
}

export function HomeView({
  classes,
  notes,
  tests,
  onNavigate,
  onOpenClass,
  onOpenNote,
  onOpenTest,
  onOpenUpgrade,
}: HomeViewProps) {
  const { user, profile, openAuthModal } = useAuth();
  const [name, setName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [exam, setExam] = useState<ExamCategory>('CDS');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');

  const freeClassesCount = classes.filter((c) => c.accessMode === 'free').length;
  const freeNotesCount = notes.filter((n) => n.accessMode === 'free').length;
  const freeTestsCount = tests.filter((t) => t.accessMode === 'free').length;

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!user) {
      openAuthModal();
      return;
    }
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/[^\d+\s-]/g, '').trim();
    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (cleanPhone.length < 8) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSending(true);
    try {
      await submitInquiry({
        userId: user.uid,
        name: cleanName,
        phone: cleanPhone,
        exam,
        message: message.trim(),
      });
      setSent(true);
      setMessage('');
    } catch {
      setFormError('Unable to send your request right now. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-20 sm:space-y-24 pb-20">
      {/* 1. Split Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 mb-3 tracking-wide">
              Maths & Reasoning · UPSC CDS · NDA · SSC · Banking · Railway
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#0F172A] dark:text-slate-50 leading-[1.12] mb-5">
              Maths & Reasoning made simple for every competitive exam.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
              Attend live and recorded online classes, read bilingual study notes with fast shortcuts, and practice timed mock tests — start free or join a full paid batch anytime.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('classes')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B1220]"
              >
                Explore Online Classes
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tests')}
                className="text-sm font-semibold text-[#0F2A56] dark:text-blue-300 hover:text-[#1D4ED8] dark:hover:text-blue-200 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Take a Free Mock Test
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              <ImageWithFallback
                src={HERO_IMAGE}
                alt="Mathematics notebook with geometry diagrams and tablet prepared for online class"
                fallbackLabel="Sankhya Academy — Maths & Reasoning Studio"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column Quick Navigation Strip */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => onNavigate('classes', 'All')}
            className="text-left p-5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Online Classes</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {classes.length} Batches
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {freeClassesCount} free · {classes.length - freeClassesCount} paid live/recorded
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('notes', 'All')}
            className="text-left p-5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Study Notes</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {notes.length} Guides
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {freeNotesCount} free · Bilingual shortcuts & PDFs
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tests', 'All')}
            className="text-left p-5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Online Mock Tests</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {tests.length} Tests
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {freeTestsCount} free · Timer & full solutions
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-left p-5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Exam Tracks</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
              5 Exams
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              CDS, NDA, SSC, Banking & Railway
            </p>
          </button>
        </div>
      </section>

      {/* 2. Choose Your Exam Track (Asymmetric Showcase) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Exam Preparation Tracks</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Choose your target exam
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
            Every chapter, formula note, and mock test is organized exam-wise so you study only what actually comes in your paper.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <div className="h-56 overflow-hidden bg-slate-100 dark:bg-slate-800">
              <ImageWithFallback
                src={DEFENSE_IMAGE}
                alt="Trigonometry diagram and geometry compass for UPSC CDS and NDA Maths"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col flex-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Defense Exams · Higher & Elementary Maths
              </p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                UPSC CDS & NDA
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
                Focused batches for Trigonometry, Geometry, Mensuration, Algebra, Calculus, Matrices & Probability with previous 10-year UPSC paper analysis.
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onNavigate('classes', 'CDS')}
                  className="text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-[#0F2A56] dark:hover:text-blue-300 transition-colors"
                >
                  Open CDS Batch
                </button>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('classes', 'NDA')}
                  className="text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-[#0F2A56] dark:hover:text-blue-300 transition-colors"
                >
                  Open NDA Batch
                </button>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('notes', 'CDS')}
                  className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                >
                  Formula Notes
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <div className="h-56 overflow-hidden bg-slate-100 dark:bg-slate-800">
              <ImageWithFallback
                src={SSC_BANKING_IMAGE}
                alt="Workbook and stopwatch for SSC, Banking, and Railway speed tests"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col flex-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Government Jobs · Speed Maths & Reasoning
              </p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                SSC, Banking & Railway
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
                Step-by-step arithmetic shortcuts, Data Interpretation, Syllogism, Puzzles, Seating Arrangement, and Number Series built for fast Prelims & Mains accuracy.
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onNavigate('classes', 'SSC')}
                  className="text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-[#0F2A56] dark:hover:text-blue-300 transition-colors"
                >
                  SSC
                </button>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('classes', 'Banking')}
                  className="text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-[#0F2A56] dark:hover:text-blue-300 transition-colors"
                >
                  Banking
                </button>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('classes', 'Railway')}
                  className="text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-[#0F2A56] dark:hover:text-blue-300 transition-colors"
                >
                  Railway
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Simple Preview of Classes, Notes & Tests */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Classes Column */}
          <div>
            <div className="flex items-baseline justify-between mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">01. Online Classes</h2>
              <button
                type="button"
                onClick={() => onNavigate('classes')}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-[#0F2A56] dark:hover:text-blue-300"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {classes.slice(0, 3).map((cls) => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => onOpenClass(cls)}
                  className="w-full text-left py-4 group transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs mb-1">
                    <span className="text-slate-500 dark:text-slate-400">{cls.exam}</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{cls.classType === 'live' ? 'Live' : 'Recorded'}</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span className={cls.accessMode === 'free' ? 'font-semibold text-[#047857] dark:text-emerald-400' : 'font-semibold text-[#B45309] dark:text-amber-400'}>
                      {cls.accessMode === 'free' ? 'Free' : `Paid · ₹${cls.price}`}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
                    {cls.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{cls.scheduleText}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Notes Column */}
          <div>
            <div className="flex items-baseline justify-between mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">02. Study Notes</h2>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-[#0F2A56] dark:hover:text-blue-300"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {notes.slice(0, 3).map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onOpenNote(note)}
                  className="w-full text-left py-4 group transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs mb-1">
                    <span className="text-slate-500 dark:text-slate-400">{note.exam}</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{note.language}</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span className={note.accessMode === 'free' ? 'font-semibold text-[#047857] dark:text-emerald-400' : 'font-semibold text-[#B45309] dark:text-amber-400'}>
                      {note.accessMode === 'free' ? 'Free' : `Paid · ₹${note.price}`}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
                    {note.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {note.pages} pages · {note.readMins} min read
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Tests Column */}
          <div>
            <div className="flex items-baseline justify-between mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">03. Mock Tests</h2>
              <button
                type="button"
                onClick={() => onNavigate('tests')}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:text-[#0F2A56] dark:hover:text-blue-300"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {tests.slice(0, 3).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTest(t)}
                  className="w-full text-left py-4 group transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs mb-1">
                    <span className="text-slate-500 dark:text-slate-400">{t.exam}</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">{t.questionCount} Qs</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span className={t.accessMode === 'free' ? 'font-semibold text-[#047857] dark:text-emerald-400' : 'font-semibold text-[#B45309] dark:text-amber-400'}>
                      {t.accessMode === 'free' ? 'Free' : `Paid · ₹${t.price}`}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
                    {t.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                    {t.durationMins} mins · {t.totalMarks} marks · -{t.negativeMark} negative
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Free vs Paid Plans */}
      <section className="bg-white dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Flexible Learning Modes</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
              Start free, upgrade whenever you are ready
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every student gets immediate access to free demo classes, core formula sheets, and weekly practice tests. Paid batches unlock complete syllabus coverage, live links, and full test series.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl p-6 flex flex-col border ${
                  plan.highlight
                    ? 'border-[#1D4ED8] dark:border-blue-500 bg-[#F8FAFC] dark:bg-slate-800/80'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <p className={`text-xs font-semibold mb-1 ${plan.highlight ? 'text-[#1D4ED8] dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}>
                  {plan.highlight ? 'Most Popular · ' : ''}{plan.examScope}
                </p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{plan.name}</h3>
                <div className="mt-3 mb-4 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-3xl font-semibold text-slate-900 dark:text-slate-100">
                    ₹{plan.price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{plan.period}</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
                  {plan.description}
                </p>
                <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 mb-6 flex-1">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    if (plan.price === 0) {
                      onNavigate('classes', 'All');
                    } else {
                      onOpenUpgrade(
                        plan.name,
                        plan.price,
                        plan.id === 'plan-defense' ? 'CDS' : 'SSC'
                      );
                    }
                  }}
                  className={`w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors ${
                    plan.highlight
                      ? 'bg-[#1D4ED8] text-white hover:bg-[#0F2A56] dark:hover:bg-blue-500'
                      : 'bg-slate-900 dark:bg-slate-700 text-white hover:bg-[#1D4ED8] dark:hover:bg-blue-600'
                  }`}
                >
                  {plan.price === 0 ? 'Start Learning Free' : 'Request Enrollment'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Meet Your Teacher + Callback Form */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="sm:w-44 lg:w-full h-64 sm:h-auto lg:h-72 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
              <ImageWithFallback
                src={MENTOR_IMAGE}
                alt="Senior Maths and Reasoning Faculty"
                fallbackLabel="Senior Faculty"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Senior Maths & Reasoning Faculty
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                Clear concepts, zero rote memorization
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                Focused guidance built for Indian competitive exam students. Every topic begins from basic fundamentals in simple Hinglish/English, followed by exam-speed shortcuts and previous-year questions.
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span>10+ Years Teaching</span>
                <span aria-hidden="true">·</span>
                <span>Bilingual Explanations</span>
                <span aria-hidden="true">·</span>
                <span>Direct Doubt Support</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 mb-1.5">Free Demo & Guidance</p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              Ask about upcoming batches or book a free demo class
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Not sure whether to start with Free practice or a Paid batch? Share your target exam and mobile number for a quick callback from the teacher.
            </p>

            {sent ? (
              <div className="p-5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg space-y-2">
                <p className="text-sm font-semibold text-[#047857] dark:text-emerald-400">Inquiry received</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Thank you! Your teacher will review your exam goal and get back to you shortly with the next free demo class link.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline pt-1"
                >
                  Send another question
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleInquiry(e)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="inq-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Student Name
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Mobile / WhatsApp Number
                    </label>
                    <input
                      id="inq-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit number"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="inq-exam" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Target Exam
                    </label>
                    <select
                      id="inq-exam"
                      value={exam}
                      onChange={(e) => setExam(e.target.value as ExamCategory)}
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    >
                      {EXAM_OPTIONS.map((ex) => (
                        <option key={ex} value={ex}>
                          {ex}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="inq-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Question (optional)
                    </label>
                    <input
                      id="inq-msg"
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="e.g., Need evening CDS Maths batch"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
                    {formError}
                  </p>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-4">
                  <button
                    type="submit"
                    disabled={sending}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0F2A56] dark:bg-blue-600 hover:bg-[#1D4ED8] dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {!user
                      ? 'Sign In & Request Callback'
                      : sending
                      ? 'Sending...'
                      : 'Request Free Demo Callback'}
                  </button>
                  {!user && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Sign in with Email or Google to save your inquiry.
                    </span>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
