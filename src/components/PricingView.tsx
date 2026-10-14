import React, { useEffect, useRef, useState } from 'react';
import { 
  ShieldCheck, 
  Sparkles, 
  Check, 
  Zap, 
  TrendingUp, 
  Building2, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  ArrowRight, 
  Star,
  Users,
  CheckCircle2,
  Clock,
  Flame,
  Mail,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PosterProfile } from '../types';
import { useCurrency } from '../utils/currency';
import { payWithPaystack } from '../utils/paystack';
import { verifyPaystackPayment, prioritySupportLink } from '../lib/api';
import { LegalModal } from './LegalModal';

interface PricingViewProps {
  currentUser: PosterProfile;
  onActivateVerification: (plan: 'monthly' | 'yearly') => void;
  onOpenCreate: () => void;
  // Opens the Featured Boost checkout (pick a listing → Paystack).
  onBoostListing: () => void;
  onSelectTab?: (tab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile') => void;
}

export const PricingView: React.FC<PricingViewProps> = ({
  currentUser,
  onActivateVerification,
  onOpenCreate,
  onBoostListing,
  onSelectTab,
}) => {
  const [activePlan, setActivePlan] = useState<'starter' | 'verified' | 'featured'>('verified');

  const getCardPosition = (plan: 'starter' | 'verified' | 'featured'): 'center' | 'left' | 'right' => {
    if (activePlan === plan) return 'center';
    if (activePlan === 'verified') {
      return plan === 'starter' ? 'left' : 'right';
    }
    if (activePlan === 'starter') {
      return plan === 'featured' ? 'left' : 'right';
    }
    return plan === 'verified' ? 'left' : 'right';
  };

  // ---------- carousel motion ----------
  // Cards are positioned with real CSS transforms (animated with a springy ease), follow
  // your finger/mouse while dragging, tilt in 3D under the pointer, and can be moved with
  // the arrows, the dots, the keyboard, or by tapping a side card.
  const PLAN_ORDER = ['starter', 'verified', 'featured'] as const;
  type Plan = (typeof PLAN_ORDER)[number];
  const goTo = (plan: Plan) => setActivePlan(plan);
  const step = (dir: 1 | -1) => {
    const i = PLAN_ORDER.indexOf(activePlan);
    setActivePlan(PLAN_ORDER[(i + dir + PLAN_ORDER.length) % PLAN_ORDER.length]);
  };

  const [isNarrow, setIsNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const reduceMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [dragPx, setDragPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; id: number } | null>(null);
  const suppressClick = useRef(false);
  const SWIPE_THRESHOLD = 60;

  const onStagePointerDown = (e: React.PointerEvent) => {
    // Let form fields and buttons inside the cards work normally.
    if ((e.target as HTMLElement).closest('input, button, a, select, textarea, label')) return;
    dragStart.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    suppressClick.current = false;
  };
  const onStagePointerMove = (e: React.PointerEvent) => {
    const start = dragStart.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!isDragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; // vertical scroll wins
      setIsDragging(true);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    // Resist a little past the threshold so it feels elastic.
    const resisted = Math.sign(dx) * Math.min(Math.abs(dx), 220 + (Math.abs(dx) - 220) * 0.25);
    setDragPx(resisted);
  };
  const endDrag = () => {
    if (isDragging) {
      suppressClick.current = true;
      if (dragPx <= -SWIPE_THRESHOLD) step(1);
      else if (dragPx >= SWIPE_THRESHOLD) step(-1);
    }
    dragStart.current = null;
    setIsDragging(false);
    setDragPx(0);
  };

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const onCenterMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging || reduceMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x: -py * 7, y: px * 9 });
  };
  const resetTilt = () => setTilt({ x: 0, y: 0 });
  useEffect(resetTilt, [activePlan]);

  const cardStyle = (pos: 'center' | 'left' | 'right'): React.CSSProperties => {
    const offset = pos === 'center' ? 0 : pos === 'left' ? -1 : 1;
    const spread = isNarrow ? 46 : 57; // % of card width
    const dragTurn = Math.max(-1, Math.min(1, dragPx / 260)); // -1..1 while dragging
    const isCenter = pos === 'center';
    const rotateY = offset * -22 + dragTurn * 14 + (isCenter ? tilt.y : 0);
    const rotateX = isCenter ? tilt.x : 0;
    const scale = isCenter ? 1 - Math.abs(dragTurn) * 0.05 : 0.86 + Math.abs(dragTurn) * 0.04;
    return {
      transform: `translate3d(calc(${offset * spread}% + ${dragPx * (isCenter ? 1 : 0.6)}px), 0, ${isCenter ? 0 : -80}px) rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale(${scale})`,
      opacity: isCenter ? 1 : 0.72,
      filter: isCenter ? 'none' : 'saturate(0.8) brightness(0.98)',
      zIndex: isCenter ? 30 : 10,
      transition: isDragging
        ? 'none'
        : reduceMotion
        ? 'transform 200ms ease, opacity 200ms ease'
        : 'transform 700ms cubic-bezier(0.22, 1.2, 0.36, 1), opacity 500ms ease, filter 500ms ease, box-shadow 500ms ease',
      transformStyle: 'preserve-3d',
    };
  };
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [isActivating, setIsActivating] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [checkoutEmail, setCheckoutEmail] = useState(currentUser.email || '');
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy' | null>(null);

  const { activeConfig } = useCurrency();

  // Base pricing calculations in NGN
  const monthlyPriceNaira = 500;
  const regularYearlyNaira = 500 * 12; // 6,000
  const discountRate = 0.08; // 8% discount
  const discountSavingsNaira = regularYearlyNaira * discountRate; // 480
  const yearlyPriceNaira = regularYearlyNaira - discountSavingsNaira; // 5,520
  const effectiveMonthlyInYearly = Math.round(yearlyPriceNaira / 12); // ~460

  const handleActivate = (plan: 'monthly' | 'yearly') => {
    setPaymentError('');

    if (!checkoutEmail.trim() || !checkoutEmail.includes('@')) {
      setPaymentError('Enter a valid email address first — it\'s where your Paystack receipt goes.');
      return;
    }

    setIsActivating(true);
    const amountNaira = plan === 'yearly' ? yearlyPriceNaira : monthlyPriceNaira;

    payWithPaystack({
      email: checkoutEmail.trim(),
      amountNaira,
      metadata: {
        userId: currentUser.id,
        handle: currentUser.handle,
        plan,
        purpose: 'verified_tick_subscription',
      },
      onSuccess: async (reference) => {
        const verification = await verifyPaystackPayment(reference, plan);
        setIsActivating(false);
        if (!verification.ok) {
          setPaymentError(
            verification.error ||
              "We couldn't confirm this payment went through. If you were charged, contact agenthq.support@gmail.com with your reference: " +
                reference
          );
          return;
        }
        onActivateVerification(plan);
        const planName = plan === 'yearly' ? 'Yearly Plan (₦5,520/yr, -8% OFF)' : 'Monthly Plan (₦500/mo)';
        setToastMessage(`🎉 Congratulations! Your Verified Credibility Tick has been activated with the ${planName}!`);
        setShowSuccessToast(true);
        setTimeout(() => setShowSuccessToast(false), 5000);
      },
      onClose: () => {
        setIsActivating(false);
      },
      onError: (message) => {
        setIsActivating(false);
        setPaymentError(message);
      },
    });
  };

  const isVerified = currentUser.verified;

  const faqs = [
    {
      q: 'What is the Verified Credibility Tick?',
      a: 'The Verified Credibility Tick is the official red & white verification badge displayed beside your name across AgentsHQ. It appears on your profile header, every shop/apartment listing you post, your client reviews, and in shared links. It signals to buyers and tenants that your identity and listings are vetted, boosting inquiries by up to 3x.'
    },
    {
      q: 'How is the -8% annual discount calculated for the Verified Tick?',
      a: 'The monthly rate is ₦500. Over 12 months, that would normally be 12 × ₦500 = ₦6,000. With our 8% annual commitment discount (-₦480), you pay only ₦5,520 for a full year of verification (which works out to only ~₦460 per month).'
    },
    {
      q: 'Can I post listings without paying for a plan?',
      a: 'Yes, absolutely! The Free Starter Plan allows any user or agent to post unlimited shop leases, apartment rentals, barber services, and professional tasks for free. The Verified Credibility Tick is an optional trust and visibility accelerator.'
    },
    {
      q: 'What is the difference between Verified Tick and Featured Listing Boost?',
      a: 'The Verified Tick attaches to YOU as an agent or business owner, giving you credibility across all your posts and client interactions. A Featured Listing Boost (₦1,500 for 14 days) pins a specific property or shop to the very top of its category feed for rapid leasing.'
    },
    {
      q: 'Can I switch between monthly and yearly billing anytime?',
      a: 'Yes. You can upgrade from Monthly to Yearly anytime to lock in the 8% annual discount. Your new renewal date will automatically be extended by 1 full year.'
    }
  ];

  return (
    <div id="pricing-view-container" className="page-in space-y-8 pb-12 max-w-6xl mx-auto">
      {/* Success Notification Toast */}
      {showSuccessToast && (
        <div 
          id="pricing-success-toast"
          className="p-4 rounded-2xl bg-emerald-600 text-white shadow-xl flex items-center justify-between gap-3 animate-in slide-in-from-top duration-300"
        >
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-white" />
            <p className="text-xs sm:text-sm font-bold">{toastMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowSuccessToast(false)}
            className="text-white/80 hover:text-white text-xs font-black uppercase px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hero Header Section */}
      <div className="rise-in text-center space-y-3 pt-2 sm:pt-4">
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full glass-pill border border-brand-500/30 text-brand-600 text-xs font-black shadow-xs">
          <ShieldCheck className="w-4 h-4 text-brand-600" />
          <span>Unfair Advantage for Elite Agents & Closers</span>
        </div>
        
        <h1 className="font-display text-[30px] sm:text-[52px] text-[var(--ink)] max-w-4xl mx-auto">
          Command Authority. Dominate the Feed. Close Faster.
        </h1>
        
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Step into the spotlight with verified credibility, prime search dominance, and high-intent buyer inquiries. Zero friction, zero hidden fees—just pure momentum.
        </p>

        {/* Sleek Modern Billing Cycle Toggle */}
        <div className="pt-4 flex items-center justify-center">
          <div className="p-1.5 rounded-full bg-slate-200/80 backdrop-blur-md border border-slate-300/80 shadow-inner inline-flex items-center space-x-1">
            <button
              type="button"
              id="btn-billing-monthly"
              onClick={() => setBillingCycle('monthly')}
              className={`px-5 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-white text-slate-950 shadow-md shadow-black/5'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Monthly
            </button>
            
            <button
              type="button"
              id="btn-billing-yearly"
              onClick={() => setBillingCycle('yearly')}
              className={`inline-flex items-center space-x-2 px-5 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer ${
                billingCycle === 'yearly'
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <span>Yearly</span>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                billingCycle === 'yearly' ? 'bg-white text-brand-600' : 'bg-brand-100 text-brand-600'
              }`}>
                Save 8%
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 3D Smooth Sliding Pricing Cards Carousel */}
      <div data-reveal="zoom" className="relative w-full max-w-5xl mx-auto py-2">
        {/* Navigation Side Chevrons */}
        <button
          type="button"
          aria-label="Slide to previous plan"
          onClick={() => step(-1)}
          className="absolute left-0 sm:left-2 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full glass-panel border border-white/90 shadow-xl flex items-center justify-center text-slate-700 hover:text-slate-950 hover:bg-white cursor-pointer active:scale-95 transition-all"
        >
          <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
        </button>
        <button
          type="button"
          aria-label="Slide to next plan"
          onClick={() => step(1)}
          className="absolute right-0 sm:right-2 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full glass-panel border border-white/90 shadow-xl flex items-center justify-center text-slate-700 hover:text-slate-950 hover:bg-white cursor-pointer active:scale-95 transition-all"
        >
          <ChevronRight className="w-6 h-6 stroke-[2.5]" />
        </button>

        {/* Carousel Stage: All three cards always showing in one place */}
        <div
          className={`relative w-full min-h-[640px] sm:min-h-[600px] flex items-center justify-center overflow-x-clip py-4 outline-none touch-pan-y ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{ perspective: '1400px' }}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Pricing plans — swipe, drag or use the arrow keys"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') step(1);
            if (e.key === 'ArrowLeft') step(-1);
          }}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {/* Card 1: Starter Agent */}
          {(() => {
            const pos = getCardPosition('starter');
            const isCenter = pos === 'center';
            return (
              <div
                id="card-plan-starter"
                onClick={() => {
                  if (suppressClick.current) return;
                  if (!isCenter) setActivePlan('starter');
                }}
                style={cardStyle(pos)}
                onMouseMove={isCenter ? onCenterMouseMove : undefined}
                onMouseLeave={isCenter ? resetTilt : undefined}
                className={`absolute w-[86%] sm:w-[420px] md:w-[440px] h-[580px] sm:h-[550px] flex flex-col justify-between select-none [will-change:transform] ${
                  isCenter
                    ? 'shadow-2xl glass-card rounded-3xl p-6 sm:p-7 border-2 border-slate-300 ring-4 ring-slate-400/10 pointer-events-auto'
                    : pos === 'left'
                    ? 'sm:md:shadow-xl glass-card rounded-3xl p-6 sm:p-7 border border-slate-300/80 cursor-pointer'
                    : 'sm:md:shadow-xl glass-card rounded-3xl p-6 sm:p-7 border border-slate-300/80 cursor-pointer'
                }`}
              >
                {!isCenter && (
                  <div className="absolute inset-0 z-20 rounded-3xl bg-white/20 hover:bg-transparent cursor-pointer transition-opacity flex items-center justify-center group">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/85 text-white text-[11px] font-bold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-sm">
                      Click to bring to front
                    </span>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                      Free Forever
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">Starter</span>
                  </div>

                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900">Starter Agent</h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Everything you need to list shops, homes, barbers, and local services across AgentsHQ.
                    </p>
                  </div>

                  <div className="pt-2 pb-2 border-y border-slate-200/70">
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-3xl sm:text-4xl font-black text-slate-900">₦0</span>
                      <span className="text-xs text-slate-500 font-bold">/ forever</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">No credit card or setup fees required</p>
                  </div>

                  {/* Feature List */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Unlimited listings in all 6 categories</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Direct WhatsApp & Call contact buttons</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Standard profile page with client reviews</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Level 0: Unranked role status (upgradeable)</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Standard marketplace category search visibility</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCreate();
                    }}
                    className="glass-button w-full py-3.5 px-6 rounded-xl text-slate-900 text-xs sm:text-sm font-black transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-md hover:shadow-lg"
                  >
                    <span>Post Free Listing</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Card 2: Verified Agent Tick */}
          {(() => {
            const pos = getCardPosition('verified');
            const isCenter = pos === 'center';
            return (
              <div
                id="card-plan-verified"
                onClick={() => {
                  if (suppressClick.current) return;
                  if (!isCenter) setActivePlan('verified');
                }}
                style={cardStyle(pos)}
                onMouseMove={isCenter ? onCenterMouseMove : undefined}
                onMouseLeave={isCenter ? resetTilt : undefined}
                className={`absolute w-[86%] sm:w-[420px] md:w-[440px] h-[580px] sm:h-[550px] flex flex-col justify-between select-none [will-change:transform] ${
                  isCenter
                    ? 'shadow-2xl glass-card rounded-3xl p-6 sm:p-7 border-2 border-brand-500 ring-4 ring-brand-500/15 pointer-events-auto'
                    : pos === 'left'
                    ? 'sm:md:shadow-xl glass-card rounded-3xl p-6 sm:p-7 border-2 border-brand-400/80 cursor-pointer'
                    : 'sm:md:shadow-xl glass-card rounded-3xl p-6 sm:p-7 border-2 border-brand-400/80 cursor-pointer'
                }`}
              >
                {!isCenter && (
                  <div className="absolute inset-0 z-20 rounded-3xl bg-white/20 hover:bg-transparent cursor-pointer transition-opacity flex items-center justify-center group">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-brand-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-sm">
                      Click to bring to front
                    </span>
                  </div>
                )}

                {/* Most Popular Badge */}
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-brand-600 to-brand-800 text-white text-[11px] font-black uppercase tracking-wider shadow-md flex items-center space-x-1.5 border border-brand-400/40">
                  <Sparkles className="w-3.5 h-3.5 fill-white" />
                  <span>Most Popular • High Trust</span>
                </div>

                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-black uppercase tracking-wider text-brand-600">Verified Credibility</span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-brand-100/90 text-brand-700 border border-brand-200/50">
                        {billingCycle === 'yearly' ? '8% Off' : 'Standard'}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-brand-500">Verified</span>
                  </div>

                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center space-x-2">
                      <span>Verified Agent Tick</span>
                      <ShieldCheck className="w-6 h-6 text-brand-600 fill-brand-100" />
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      Official credibility checkmark that instantly builds trust with tenants and clients.
                    </p>
                  </div>

                  <div className="pt-2 pb-2 border-y border-brand-200/60">
                    <div className="flex items-baseline space-x-2">
                      <span className="text-3xl sm:text-4xl font-black text-slate-950">
                        {billingCycle === 'yearly' ? '₦5,520' : '₦500'}
                      </span>
                      <span className="text-xs text-slate-600 font-bold">
                        {billingCycle === 'yearly' ? '/ year' : '/ month'}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center text-[11px]">
                      {billingCycle === 'yearly' ? (
                        <span className="text-emerald-700 font-black flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Includes 8% annual discount (saved ₦480)</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">
                          ₦500 billed monthly • or switch to yearly for ₦5,520
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Feature List */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-start space-x-2.5 text-xs text-slate-800 font-medium">
                      <div className="w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span><strong className="text-slate-950 font-bold">Official Verified Checkmark</strong> on profile</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-800 font-medium">
                      <div className="w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span><strong className="text-slate-950 font-bold">Priority Search Ranking</strong> above unverified</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-800 font-medium">
                      <div className="w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span><strong className="text-slate-950 font-bold">Up to 3x More Inquiries</strong> via trust assurance</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-800 font-medium">
                      <div className="w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span>Verified mark on shared WhatsApp & social previews</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-800 font-medium">
                      <div className="w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span>Direct priority WhatsApp & agency support</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  {isVerified ? (
                    <div className="space-y-2.5">
                      <div className="p-3.5 rounded-xl glass-panel text-emerald-800 text-xs font-bold text-center flex items-center justify-center space-x-2 border border-emerald-300/80 w-full">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>
                          Verified Tick Active ({currentUser.verificationPlan || 'Active'}
                          {currentUser.verificationExpiry ? ` · until ${new Date(currentUser.verificationExpiry).toDateString()}` : ''})
                        </span>
                      </div>
                      <a
                        href={prioritySupportLink(currentUser)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                      >
                        Contact Priority Support
                      </a>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          value={checkoutEmail}
                          onChange={(e) => setCheckoutEmail(e.target.value)}
                          placeholder="Email for Paystack receipt"
                          className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 outline-none"
                        />
                      </div>
                      {paymentError && (
                        <p className="text-[11px] font-semibold text-red-600">{paymentError}</p>
                      )}
                      <button
                        type="button"
                        id="btn-activate-verified-plan"
                        disabled={isActivating}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleActivate(billingCycle);
                        }}
                        className="glass-button-primary w-full py-3.5 px-6 rounded-xl text-white text-xs sm:text-sm font-black shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center space-x-2"
                      >
                        {isActivating ? (
                          <span>Opening Paystack Checkout...</span>
                        ) : (
                          <>
                            <ShieldCheck className="w-4 h-4" />
                            <span>Get Verified Tick ({billingCycle === 'yearly' ? '₦5,520/yr' : '₦500/mo'})</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Card 3: Featured Boost */}
          {(() => {
            const pos = getCardPosition('featured');
            const isCenter = pos === 'center';
            return (
              <div
                id="card-plan-featured"
                onClick={() => {
                  if (suppressClick.current) return;
                  if (!isCenter) setActivePlan('featured');
                }}
                style={cardStyle(pos)}
                onMouseMove={isCenter ? onCenterMouseMove : undefined}
                onMouseLeave={isCenter ? resetTilt : undefined}
                className={`absolute w-[86%] sm:w-[420px] md:w-[440px] h-[580px] sm:h-[550px] flex flex-col justify-between select-none [will-change:transform] ${
                  isCenter
                    ? 'shadow-2xl glass-card rounded-3xl p-6 sm:p-7 border-2 border-amber-400 ring-4 ring-amber-500/15 pointer-events-auto'
                    : pos === 'left'
                    ? 'sm:md:shadow-xl glass-card rounded-3xl p-6 sm:p-7 border-2 border-amber-300/80 cursor-pointer'
                    : 'sm:md:shadow-xl glass-card rounded-3xl p-6 sm:p-7 border-2 border-amber-300/80 cursor-pointer'
                }`}
              >
                {!isCenter && (
                  <div className="absolute inset-0 z-20 rounded-3xl bg-white/20 hover:bg-transparent cursor-pointer transition-opacity flex items-center justify-center group">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-amber-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-sm">
                      Click to bring to front
                    </span>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200/50">
                      Per-Listing Boost
                    </span>
                    <span className="text-[11px] font-bold text-amber-600">Featured</span>
                  </div>

                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center space-x-2">
                      <span>Featured Boost</span>
                      <Flame className="w-6 h-6 text-amber-500" />
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Pin high-value shops, prime rental homes, or urgent professional services to the very top.
                    </p>
                  </div>

                  <div className="pt-2 pb-2 border-y border-amber-200/60">
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-3xl sm:text-4xl font-black text-slate-900">₦1,500</span>
                      <span className="text-xs text-slate-500 font-bold">/ 14 days</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">One-time payment per featured listing • Auto-expires cleanly</p>
                  </div>

                  {/* Feature List */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span><strong className="text-slate-900">Top-pinned position</strong> in category feeds</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span><strong className="text-slate-900">Glowing "FEATURED" badge</strong> on listing card</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>Up to 5x more clicks, shares, and client calls</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>Featured in weekly AgentsHQ local community digests</span>
                    </div>
                    <div className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>Priority highlight in search results across categories</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onBoostListing();
                    }}
                    className="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center justify-center space-x-2 shadow-md shadow-amber-500/20 active:scale-98"
                  >
                    <Zap className="w-4 h-4" />
                    <span>Boost a Listing (₦1,500)</span>
                  </button>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Plan dots: tap to jump; the active one stretches into a pill */}
        <div className="flex items-center justify-center gap-2 -mt-1" role="tablist" aria-label="Choose a plan">
          {PLAN_ORDER.map((plan) => {
            const active = activePlan === plan;
            const color = plan === 'starter' ? 'bg-slate-500' : plan === 'verified' ? 'bg-brand-600' : 'bg-amber-500';
            const label = plan === 'starter' ? 'Starter' : plan === 'verified' ? 'Verified' : 'Featured';
            return (
              <button
                key={plan}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${label} plan`}
                onClick={() => goTo(plan)}
                className={`h-2.5 rounded-full cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.22,1.2,0.36,1)] ${
                  active ? `w-8 ${color} shadow-md` : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Frequently Asked Questions in Glass Form */}
      <div data-reveal className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 border border-white/70">
        <div>
          <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center space-x-2">
            <HelpCircle className="w-5 h-5 text-brand-600" />
            <span>Frequently Asked Questions</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Everything you need to know about plans, verification, and payments.
          </p>
        </div>

        <div className="space-y-2 pt-2">
          {faqs.map((faq, index) => {
            const isOpen = openFaqIndex === index;
            return (
              <div 
                key={index}
                className="glass-card rounded-2xl overflow-hidden transition-all border border-white/70"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                  className="w-full p-4 text-left flex items-center justify-between space-x-3 cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-bold text-slate-900">{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-white/50">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Assistance Banner in Glass Form */}
      <div data-reveal className="p-6 sm:p-8 rounded-3xl bg-[#e11d2e] backdrop-blur-md border border-white/20 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1 text-center sm:text-left">
          <h4 className="text-base sm:text-lg font-black tracking-tight">Need an Agency or Custom Team Plan?</h4>
          <p className="text-xs text-slate-300 max-w-md">
            Manage multiple agents, commercial property portfolios, and bulk shop leases with our Agency package.
          </p>
        </div>
        <div className="shrink-0">
          <a
            id="btn-contact-agency-support"
            href="mailto:agenthq.support@gmail.com?subject=Agency%20Plan%20Inquiry"
            className="glass-button inline-flex items-center space-x-2 px-6 py-3 rounded-xl !bg-white/95 hover:!bg-white text-slate-900 text-xs font-black shrink-0 transition-all cursor-pointer shadow-md active:scale-98"
          >
            <Mail className="w-4 h-4 text-brand-600 shrink-0" />
            <span>Contact Agency Support</span>
          </a>
        </div>
      </div>

      {/* Legal Links */}
      <div className="flex items-center justify-center space-x-4 pb-2">
        <button
          type="button"
          onClick={() => setLegalModalType('terms')}
          className="text-[11px] font-bold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer underline underline-offset-2"
        >
          Terms of Service
        </button>
        <span className="text-slate-300">•</span>
        <button
          type="button"
          onClick={() => setLegalModalType('privacy')}
          className="text-[11px] font-bold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer underline underline-offset-2"
        >
          Privacy Policy
        </button>
      </div>

      <LegalModal
        isOpen={legalModalType !== null}
        onClose={() => setLegalModalType(null)}
        type={legalModalType || 'terms'}
        zIndex="z-[85]"
      />
    </div>
  );
};
