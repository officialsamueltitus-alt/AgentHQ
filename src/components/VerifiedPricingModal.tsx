import React, { useState } from 'react';
import { 
  CheckCircle2, 
  X, 
  ShieldCheck, 
  Sparkles, 
  Check, 
  Zap, 
  TrendingUp,
  Award,
  Crown,
  Mail,
  AlertCircle
} from 'lucide-react';
import { PosterProfile } from '../types';
import { useCurrency } from '../utils/currency';
import { payWithPaystack } from '../utils/paystack';
import { verifyPaystackPayment } from '../lib/api';

interface VerifiedPricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: PosterProfile;
  onActivateVerification: (plan: 'monthly' | 'yearly') => void;
}

export const VerifiedPricingModal: React.FC<VerifiedPricingModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onActivateVerification,
}) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [isProcessing, setIsProcessing] = useState(false);
  const [email, setEmail] = useState(currentUser.email || '');
  const [paymentError, setPaymentError] = useState('');
  const { formatPrice } = useCurrency();

  if (!isOpen) return null;

  // Monthly base: ₦500
  const monthlyPriceNaira = 500;
  // Yearly calculation: 500 * 12 = 6,000; -8% discount = 6,000 * 0.92 = 5,520
  const regularYearlyNaira = monthlyPriceNaira * 12; // 6,000
  const discountRate = 0.08; // 8%
  const discountAmountNaira = regularYearlyNaira * discountRate; // 480
  const yearlyPriceNaira = regularYearlyNaira - discountAmountNaira; // 5,520
  const effectiveMonthlyInYearly = Math.round(yearlyPriceNaira / 12); // ~460

  const handleSubscribe = () => {
    setPaymentError('');

    if (!email.trim() || !email.includes('@')) {
      setPaymentError('Enter a valid email address to receive your payment receipt.');
      return;
    }

    setIsProcessing(true);
    const amountNaira = billingCycle === 'yearly' ? yearlyPriceNaira : monthlyPriceNaira;

    payWithPaystack({
      email: email.trim(),
      amountNaira,
      metadata: {
        userId: currentUser.id,
        handle: currentUser.handle,
        plan: billingCycle,
        purpose: 'verified_tick_subscription',
      },
      onSuccess: async (reference) => {
        const verification = await verifyPaystackPayment(reference, billingCycle);
        setIsProcessing(false);
        if (!verification.ok) {
          setPaymentError(
            verification.error ||
              "We couldn't confirm this payment went through. If you were charged, contact agenthq.support@gmail.com with your reference: " +
                reference
          );
          return;
        }
        onActivateVerification(billingCycle);
        onClose();
      },
      onClose: () => {
        setIsProcessing(false);
      },
      onError: (message) => {
        setIsProcessing(false);
        setPaymentError(message);
      },
    });
  };

  const isAlreadyVerified = currentUser.verified;

  return (
    <div 
      id="verified-pricing-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        id="verified-pricing-dialog"
        className="w-full max-w-lg glass-panel rounded-3xl shadow-2xl border border-white/70 overflow-hidden my-auto max-h-[92dvh] flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with High-Trust Accent */}
        <div className="relative bg-gradient-to-r from-brand-600/90 via-brand-800/85 to-slate-900/90 text-white p-5 sm:p-6 pb-6 backdrop-blur-md border-b border-white/20">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification modal"
            className="absolute top-4 right-4 w-8 h-8 rounded-full glass-button !bg-black/40 hover:!bg-black/60 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/30"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center space-x-2.5 mb-2">
            <div className="w-10 h-10 rounded-2xl glass-pill !p-0 flex items-center justify-center border border-white/40 !bg-white/20">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider glass-pill !bg-white/20 px-2 py-0.5 rounded-full text-white/95 border border-white/30">
                Credibility & Trust
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Get Verified Tick
              </h3>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-white/90 leading-relaxed mt-1">
            Build instant client trust, authenticate your agent identity, and stand out across all listings with the official Verified Tick.
          </p>

          {isAlreadyVerified && (
            <div className="mt-3 inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl glass-pill !bg-white/25 text-white text-xs font-bold border border-white/40">
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <span>Your profile is currently Verified</span>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 overscroll-contain">
          {/* Billing Cycle Toggle */}
          <div className="glass-card p-1.5 rounded-2xl flex items-center justify-center relative border border-white/60">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'glass-button !bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                billingCycle === 'yearly'
                  ? 'glass-button-primary text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Yearly Subscription</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-extrabold ${
                billingCycle === 'yearly' ? 'bg-white text-brand-700' : 'bg-brand-100 text-brand-700'
              }`}>
                -8% OFF
              </span>
            </button>
          </div>

          {/* Pricing Card Display */}
          {billingCycle === 'yearly' ? (
            <div className="p-5 rounded-2xl border-2 border-brand-500/80 glass-panel-subtle bg-brand-50/40 relative">
              <div className="absolute -top-3 right-4 glass-button-primary text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs">
                Best Value (-8%)
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-2">
                <div>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-3xl font-black text-slate-900">
                      ₦{yearlyPriceNaira.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-500 font-bold">/ year</span>
                    <span className="line-through text-xs text-slate-400 font-semibold">
                      ₦{regularYearlyNaira.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Equivalent to ~₦{effectiveMonthlyInYearly}/month (save ₦{discountAmountNaira.toLocaleString()} yearly)
                  </p>
                </div>
              </div>

              {/* Exact Calculation Breakdown */}
              <div className="mt-3 p-3 glass-card rounded-xl border border-brand-200/80 text-[11px] text-slate-700 space-y-1">
                <div className="flex justify-between font-medium">
                  <span>Standard 12 Months (₦500 × 12):</span>
                  <span>₦{regularYearlyNaira.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>Annual Discount (-8%):</span>
                  <span>-₦{discountAmountNaira.toLocaleString()}</span>
                </div>
                <div className="border-t border-slate-200/60 pt-1 flex justify-between font-black text-slate-900 text-xs">
                  <span>Total Subscription Cost:</span>
                  <span className="text-brand-600">₦{yearlyPriceNaira.toLocaleString()} / year</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl border border-white/60 glass-panel-subtle">
              <div className="flex items-baseline space-x-2 mb-1">
                <span className="text-3xl font-black text-slate-900">
                  ₦{monthlyPriceNaira.toLocaleString()}
                </span>
                <span className="text-xs text-slate-500 font-bold">/ month</span>
              </div>
              <p className="text-xs text-slate-600">
                Simple month-to-month subscription. Flexible, cancel anytime with one tap.
              </p>
            </div>
          )}

          {/* Email for Payment Receipt */}
          {!isAlreadyVerified && (
            <div>
              <label htmlFor="verified-plan-email" className="text-xs font-black text-slate-700 mb-1.5 block">
                Email for Payment Receipt
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="verified-plan-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                />
              </div>
            </div>
          )}

          {paymentError && (
            <div className="flex items-start space-x-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{paymentError}</span>
            </div>
          )}

          {/* Credibility Perks Checklist */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
              Everything Included With Verified Tick:
            </h4>

            <div className="grid grid-cols-1 gap-2.5 text-xs text-slate-700">
              <div className="flex items-start space-x-2.5">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Official Verified Credibility Checkmark</span>
                  <span className="text-slate-500">
                    Displays prominently beside your name on your profile header, posts, listings, and client reviews.
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Priority Search Placement</span>
                  <span className="text-slate-500">
                    Your properties, shop spaces, and services are ranked above unverified listings in explore feeds.
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Instant Buyer Trust</span>
                  <span className="text-slate-500">
                    Clients contact verified agents 3x more often due to high anti-scam credibility.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 glass-panel-subtle border-t border-white/50 flex flex-col gap-2.5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl glass-button text-slate-700 text-xs font-bold transition-colors cursor-pointer text-center order-2 sm:order-1"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSubscribe}
              disabled={isProcessing}
              className="w-full sm:flex-1 py-3 px-5 rounded-xl glass-button-primary active:scale-98 text-white text-xs sm:text-sm font-black shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2 order-1 sm:order-2 disabled:opacity-60"
            >
              {isProcessing ? (
                <span>Opening Paystack Checkout...</span>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-white" />
                  <span>
                    {isAlreadyVerified ? 'Renew with Paystack' : 'Pay with Paystack'}
                    {' '}({billingCycle === 'yearly' ? '₦5,520/yr' : '₦500/mo'})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
