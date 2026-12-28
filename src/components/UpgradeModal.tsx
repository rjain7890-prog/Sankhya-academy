import { Check, CheckCircle2, Copy, ExternalLink, Loader2, MessageCircle, Smartphone, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createEnrollmentRequest, fetchPaymentSettings } from '../lib/firestoreApi';
import {
  buildUpiPayUri,
  EXAM_OPTIONS,
  isValidUpiId,
  type EnrollmentItemType,
  type ExamCategory,
  type PaymentSettings,
} from '../types/models';

interface UpgradeModalProps {
  planName: string;
  amount: number;
  defaultExam?: ExamCategory;
  itemType?: EnrollmentItemType;
  itemId?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function UpgradeModal({
  planName,
  amount,
  defaultExam = 'SSC',
  itemType = 'plan',
  itemId,
  onClose,
  onSuccess,
}: UpgradeModalProps) {
  const isSingleNote = itemType === 'note';
  const { user, profile, openAuthModal } = useAuth();
  const [phone, setPhone] = useState(profile?.phone || '');
  const [exam, setExam] = useState<ExamCategory>(defaultExam);
  const [paymentRef, setPaymentRef] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoadingPayment(true);
    fetchPaymentSettings()
      .then((data) => {
        if (active) setPaymentSettings(data);
      })
      .catch(() => {
        if (active) setPaymentSettings(null);
      })
      .finally(() => {
        if (active) setLoadingPayment(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const hasValidUpi = Boolean(paymentSettings?.upiId && isValidUpiId(paymentSettings.upiId));
  const upiUri = hasValidUpi && paymentSettings
    ? buildUpiPayUri({
        upiId: paymentSettings.upiId,
        payeeName: paymentSettings.payeeName || 'Sankhya Academy',
        amount,
        planName,
      })
    : '';

  const whatsappDigits = (paymentSettings?.whatsappNumber || '').replace(/[^\d]/g, '');
  const whatsappUrl =
    whatsappDigits.length >= 10
      ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}?text=${encodeURIComponent(
          `Hello, I paid ₹${amount} via UPI for ${planName}. Name: ${profile?.displayName || user?.displayName || 'Student'}${paymentRef.trim() ? `, UTR: ${paymentRef.trim()}` : ''}`
        )}`
      : '';

  const handleCopyUpi = async () => {
    if (!paymentSettings?.upiId) return;
    try {
      await navigator.clipboard.writeText(paymentSettings.upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Fallback silent
    }
  };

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
        itemType,
        itemId,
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
              {isSingleNote ? 'Unlock Paid PDF Note' : 'Paid Batch Enrollment'} · ₹{amount.toLocaleString('en-IN')}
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
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {isSingleNote ? 'Payment verification sent' : 'Enrollment request sent'}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
              {isSingleNote ? (
                <>
                  Your teacher has received your payment details for <strong>{planName}</strong>. Once verified, this PDF note will unlock for reading and download inside your account.
                </>
              ) : (
                <>
                  Your teacher has received your request for <strong>{planName}</strong>. Once verified, all paid classes, notes, and mock tests will unlock inside your account.
                </>
              )}
            </p>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#047857] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Send Payment Screenshot on WhatsApp
              </a>
            )}
            <div>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] dark:hover:bg-blue-500 rounded-lg transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : !user ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Sign in first so we can link paid classes, full study notes, and mock tests directly to your student account.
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
            {/* Direct UPI Payment Card */}
            {loadingPayment ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading teacher UPI payment details...
              </div>
            ) : hasValidUpi && paymentSettings ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 shrink-0">
                    <QRCodeSVG value={upiUri} size={112} level="M" />
                  </div>
                  <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
                    <p className="text-xs font-semibold text-[#047857] dark:text-emerald-400">
                      Pay directly via UPI (PhonePe / GPay / Paytm)
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {paymentSettings.payeeName || 'Sankhya Academy'} · ₹{amount.toLocaleString('en-IN')}
                    </p>
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <code className="px-2.5 py-1 text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md truncate max-w-[200px]">
                        {paymentSettings.upiId}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyUpi()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md shrink-0"
                      >
                        {copiedUpi ? <Check className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedUpi ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={upiUri}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-emerald-800 dark:hover:bg-emerald-600 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Smartphone className="w-4 h-4" />
                    Pay ₹{amount.toLocaleString('en-IN')} via UPI App
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#047857] dark:text-emerald-300 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </a>
                  )}
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {paymentSettings.paymentNote ||
                    'Payment karne ke baad 12-digit UTR / Transaction ID niche daalkar submit karein. Teacher verify karte hi paid content unlock ho jayega.'}
                </p>
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Teacher ne abhi apna UPI ID add nahi kiya hai. Aap apna phone number submit karein — teacher aapse contact karke payment & access unlock kar denge.
              </div>
            )}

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
                {hasValidUpi ? 'UPI Transaction ID / 12-Digit UTR' : 'UPI / Payment Reference (optional)'}
              </label>
              <input
                id="enr-ref"
                type="text"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder={hasValidUpi ? 'e.g., 436123456789 (after paying via UPI)' : 'Enter UTR if already paid, or leave blank for callback'}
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
                {submitting
                  ? 'Submitting...'
                  : isSingleNote
                  ? 'Submit Payment Verification'
                  : 'Submit Enrollment Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
