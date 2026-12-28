import { CheckCircle2, X } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createEnrollmentRequest } from '../lib/firestoreApi';
import { EXAM_OPTIONS, type ExamCategory } from '../types/models';

interface UpgradeModalProps {
  planName: string;
  amount: number;
  defaultExam?: ExamCategory;
  onClose: () => void;
  onSuccess?: () => void;
}

export function UpgradeModal({
  planName,
  amount,
  defaultExam = 'SSC',
  onClose,
  onSuccess,
}: UpgradeModalProps) {
  const { user, profile, openAuthModal } = useAuth();
  const [phone, setPhone] = useState(profile?.phone || '');
  const [exam, setExam] = useState<ExamCategory>(defaultExam);
  const [paymentRef, setPaymentRef] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      onClose();
      openAuthModal();
      return;
    }
    const cleanPhone = phone.replace(/[^\d+\s-]/g, '').trim();
    if (cleanPhone.length < 8) {
      setError('Please enter a valid mobile number so the teacher can reach you.');
      return;
    }
    setSubmitting(true);
    try {
      await createEnrollmentRequest({
        userId: user.uid,
        userName: profile?.displayName || user.displayName || 'Student',
        userEmail: user.email || '',
        phone: cleanPhone,
        planName,
        amount,
        exam,
        paymentRef: paymentRef.trim(),
        note: note.trim(),
      });
      setSubmitted(true);
      onSuccess?.();
    } catch {
      setError('Could not submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium text-[#B45309] dark:text-amber-400 mb-1">
              Paid Batch Enrollment · ₹{amount.toLocaleString('en-IN')}
            </p>
            <h2 id="upgrade-modal-title" className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {planName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enrollment dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#047857] dark:text-emerald-400 mx-auto" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Enrollment request sent</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
              Your teacher has received your request for <strong>{planName}</strong>. Once verified, all paid classes, notes, and mock tests will unlock inside your account.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg transition-colors"
            >
              Done
            </button>
          </div>
        ) : !user ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Sign in with Google first so we can link paid classes, full study notes, and mock tests directly to your student account.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal();
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg transition-colors"
            >
              Sign In to Continue
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              How unlock works: submit this enrollment request with your phone number (and optional UPI / transaction reference if paid directly to your teacher). Your teacher approves it from the Teacher Desk to unlock all Paid content immediately.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="enr-phone">
                  WhatsApp / Mobile Number
                </label>
                <input
                  id="enr-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98765 43210"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="enr-exam">
                  Primary Target Exam
                </label>
                <select
                  id="enr-exam"
                  value={exam}
                  onChange={(e) => setExam(e.target.value as ExamCategory)}
                  className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                >
                  {EXAM_OPTIONS.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="enr-ref">
                UPI / Payment Reference (optional)
              </label>
              <input
                id="enr-ref"
                type="text"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="Enter UTR if already paid, or leave blank for callback"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="enr-note">
                Message for Teacher (optional)
              </label>
              <textarea
                id="enr-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Preferred batch timing or exam attempt year..."
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors"
              >
                {submitting ? 'Submitting...' : 'Submit Enrollment Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
