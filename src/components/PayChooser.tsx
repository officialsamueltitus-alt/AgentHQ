import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ShieldCheck, ChevronRight, CalendarCheck2 } from 'lucide-react';
import { ListingPost } from '../types';
import { HiveMark } from './hive/HiveMark';
import { useBodyScrollLock } from '../lib/scrollLock';
import { useCurrency } from '../utils/currency';

interface Props {
  post: ListingPost;
  onClose: () => void;
  onPayNgn: () => void;
  onPayHive: () => void;
  onBook: () => void;
}

// "Buy / Book Now": how do you want to pay? Both options pay AgentsHQ escrow, never the
// seller. Methods the seller hasn't turned on are shown, but can't be picked.
export const PayChooser: React.FC<Props> = ({ post, onClose, onPayNgn, onPayHive, onBook }) => {
  useBodyScrollLock(true);
  const { describePrice } = useCurrency();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const options = [
    {
      id: 'btn-choose-ngn',
      on: Boolean(post.poster.acceptsNgn),
      onPick: onPayNgn,
      icon: <span className="text-lg font-black">₦</span>,
      tone: 'bg-[#ffe4e6] text-[#e11d2e]',
      title: 'Pay with NGN',
      sub: 'Card, bank transfer or USSD · Paystack',
    },
    {
      id: 'btn-choose-hive',
      on: Boolean(post.poster.acceptsHive),
      onPick: onPayHive,
      icon: <HiveMark tone="black" className="w-5 h-5" />,
      tone: 'bg-[#e11d2e] text-white',
      title: 'Pay with Hive',
      sub: 'HBD or HIVE · Hive Keychain or any wallet',
    },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[125] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="pay-chooser-title">
      <div
        id="pay-chooser"
        className="w-full sm:max-w-md detail-sheet rounded-t-[30px] sm:rounded-[30px] overflow-hidden flex flex-col mt-auto sm:my-auto animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-4 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 pb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-500"><span className="w-1.5 h-1.5 rounded-full bg-brand-500" />Checkout</p>
            <h3 id="pay-chooser-title" className="font-display text-[26px] text-[var(--ink)] mt-1">
              How do you want to pay?
            </h3>
            <p className="text-xs text-slate-500 mt-1 truncate">
              {post.title} · <span className="font-bold text-slate-700">{describePrice(post.price).text}</span>
              {post.pricePeriod}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="hdr-icon w-10 h-10 rounded-full bg-white ring-1 ring-slate-900/[0.07] text-slate-600 hover:text-slate-900 hover:rotate-90 flex items-center justify-center transition-all duration-500 cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 space-y-2.5">
          {options.map((o, i) => (
            <button
              key={o.id}
              id={o.id}
              type="button"
              disabled={!o.on}
              onClick={o.onPick}
              style={{ animationDelay: `${80 + i * 70}ms` }}
              className="rise-in group w-full flex items-center gap-3 p-3.5 rounded-[22px] ring-1 ring-[var(--hairline)] bg-white text-left cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-22px_rgba(15,23,42,0.6)] hover:border-brand-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none"
            >
              <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105 ${o.tone}`}>{o.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold tracking-[-0.015em] text-slate-900">{o.title}</span>
                <span className="block text-[11px] text-slate-500">{o.on ? o.sub : "This seller hasn't turned this on yet"}</span>
              </span>
              <ChevronRight className="w-5 h-5 text-slate-400 transition-transform group-hover:translate-x-1" />
            </button>
          ))}
        </div>

        <div className="mx-5 mt-3 p-3 rounded-[20px] bg-brand-500/[0.06] ring-1 ring-brand-500/15 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
          <p className="text-[11px] text-brand-900 leading-relaxed">
            You pay <strong>AgentsHQ Escrow</strong>, not the seller. We hold the money until you confirm delivery, or refund you if there's a problem.{' '}
            <a href="/refund-policy" target="_blank" rel="noopener noreferrer" className="font-bold underline">
              Refund policy
            </a>
          </p>
        </div>

        <div className="p-5 pt-3">
          <button
            id="btn-choose-book"
            type="button"
            onClick={onBook}
            className="w-full inline-flex items-center justify-center gap-2 h-12 rounded-full text-[13px] font-semibold text-slate-700 hover:bg-white ring-1 ring-dashed ring-slate-300 border border-dashed border-slate-300 cursor-pointer transition-colors"
          >
            <CalendarCheck2 className="w-4 h-4 shrink-0" /> Book a viewing or request <span className="text-slate-400 font-medium">· no payment</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
