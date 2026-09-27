import React, { useEffect, useState } from 'react';
import { X as CloseIcon, Flame, Loader2, AlertCircle, CheckCircle2, Plus } from 'lucide-react';
import { ListingPost, PosterProfile } from '../types';
import { payWithPaystack } from '../utils/paystack';
import { boostListing, BOOST_DAYS, BOOST_PRICE_NAIRA } from '../lib/api';

interface BoostListingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: PosterProfile;
  // Your own listings to choose from.
  listings: ListingPost[];
  // Pre-select this listing (e.g. "Boost this listing" on a listing you own).
  initialListingId?: string;
  onBoosted: (listing: ListingPost) => void;
  onOpenCreate: () => void;
}

// Featured Boost checkout: pick one of your listings, pay ₦1,500 with Paystack, and the
// server confirms the payment before featuring the listing for 14 days.
export const BoostListingModal: React.FC<BoostListingModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  listings,
  initialListingId,
  onBoosted,
  onOpenCreate,
}) => {
  const [selectedId, setSelectedId] = useState<string>('');
  const [email, setEmail] = useState(currentUser.email || '');
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<ListingPost | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedId(initialListingId || listings[0]?.id || '');
    setError('');
    setSuccess(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialListingId]);

  if (!isOpen) return null;

  const selected = listings.find((l) => l.id === selectedId);

  const handlePay = () => {
    setError('');
    if (!selected) {
      setError('Choose the listing you want to boost.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError("Enter a valid email address — it's where your Paystack receipt goes.");
      return;
    }
    setIsPaying(true);
    payWithPaystack({
      email: email.trim(),
      amountNaira: BOOST_PRICE_NAIRA,
      metadata: { userId: currentUser.id, listingId: selected.id, purpose: 'featured_boost' },
      onSuccess: async (reference) => {
        const result = await boostListing(selected.id, reference);
        setIsPaying(false);
        if (!result.ok || !result.listing) {
          setError(
            result.error ||
              `We couldn't confirm this payment. If you were charged, contact agenthq.support@gmail.com with reference ${reference}.`
          );
          return;
        }
        setSuccess(result.listing);
        onBoosted(result.listing);
      },
      onClose: () => setIsPaying(false),
      onError: (message) => {
        setIsPaying(false);
        setError(message);
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto"
      onClick={isPaying ? undefined : onClose}
    >
      <div
        className="w-full max-w-md glass-panel rounded-3xl shadow-2xl border border-white/70 p-5 sm:p-6 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/60">
              Featured Boost
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-1 flex items-center gap-1.5">
              Boost a Listing <Flame className="w-5 h-5 text-amber-500" />
            </h3>
            <p className="text-xs text-slate-500">
              ₦{BOOST_PRICE_NAIRA.toLocaleString()} for {BOOST_DAYS} days · pinned to the top · glowing FEATURED badge
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPaying}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {success ? (
          <div className="text-center py-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
            <p className="text-sm font-black text-slate-900">"{success.title}" is now Featured 🔥</p>
            <p className="text-xs text-slate-500 mt-1">
              Pinned to the top until {success.featuredUntil ? new Date(success.featuredUntil).toDateString() : `${BOOST_DAYS} days from now`}.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-sm font-bold text-slate-700">You don't have any listings yet.</p>
            <p className="text-xs text-slate-500 mt-1">Post a listing first, then boost it to the top.</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCreate();
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl glass-button-primary text-white text-xs font-black cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Post a Listing
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="block text-[11px] font-bold text-slate-700">Which listing?</label>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {listings.map((l) => (
                <button
                  type="button"
                  key={l.id}
                  onClick={() => setSelectedId(l.id)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left cursor-pointer transition-colors ${
                    selectedId === l.id ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  {l.images[0] && <img src={l.images[0]} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 truncate">{l.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {l.isFeatured && l.featuredUntil
                        ? `Featured until ${new Date(l.featuredUntil).toDateString()} — paying extends it ${BOOST_DAYS} days`
                        : `${l.location}`}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Receipt email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 outline-none"
                placeholder="you@example.com"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handlePay}
              disabled={isPaying || !selected}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-black cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isPaying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
              <span>{isPaying ? 'Waiting for Paystack...' : `Pay ₦${BOOST_PRICE_NAIRA.toLocaleString()} with Paystack`}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
