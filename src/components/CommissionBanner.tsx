import React from 'react';
import { Sparkles } from 'lucide-react';
import { ListingPost } from '../types';
import { useCurrency, formatMoney } from '../utils/currency';

// What a promoter earns for bringing a buyer/tenant/client — shown so the amount is clear
// at a glance: "Earn ₦50,000", with the equivalent in the visitor's currency and any note.
export const CommissionBanner: React.FC<{ post: ListingPost; variant?: 'card' | 'detail' | 'chip' }> = ({ post, variant = 'card' }) => {
  const { currency, convert, hiveLive } = useCurrency();
  const amount = post.affiliateCommissionAmount;
  const code = post.affiliateCommissionCurrency;

  if (!(amount && amount > 0 && code) && !post.affiliateCommission) return null;

  const earn = amount && code ? formatMoney(amount, code) : null;
  const equivalent = amount && code && currency !== code && (currency !== 'HIVE' || hiveLive) ? formatMoney(convert(amount, code, currency), currency) : null;
  const note = post.affiliateCommission;

  // One slim line for listing cards.
  if (variant === 'chip') {
    return (
      <span className="mt-2.5 inline-flex max-w-full items-center gap-1.5 h-7 pl-1 pr-2.5 rounded-full bg-emerald-500/[0.09] text-emerald-800 text-[11.5px] font-semibold" title="Referral commission: paid by the poster to anyone who brings a paying buyer, tenant or client">
        <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
          <Sparkles className="w-3 h-3" />
        </span>
        <span className="truncate">
          {earn ? `Earn ${earn}` : note}
          {equivalent && <span className="chip-sub font-medium text-emerald-700/70"> ≈ {equivalent}</span>}
          <span className="chip-sub font-medium text-emerald-700/70"> · refer & earn</span>
        </span>
      </span>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/12 to-emerald-500/[0.03] border border-emerald-500/25">
        <div className="flex items-start gap-2.5">
          <span className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-wider text-emerald-800">Referral commission</p>
            {earn ? (
              <p className="text-xl font-black text-emerald-700 leading-tight">
                Earn {earn}
                {equivalent && <span className="text-sm font-bold text-emerald-800/80"> ≈ {equivalent}</span>}
              </p>
            ) : (
              <p className="text-base font-black text-emerald-700">{note}</p>
            )}
            <p className="commission-note text-xs text-emerald-900/70 mt-1">
              Paid by the poster to anyone who brings a paying buyer, tenant or client for this listing.
              {earn && note ? ` ${note}.` : ''}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3 py-2 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-emerald-500/[0.06] to-transparent border border-emerald-500/20 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_-6px_rgba(16,185,129,0.8)]">
          <Sparkles className="w-3.5 h-3.5" />
        </span>
        <div className="min-w-0 leading-tight">
          <span className="block text-[13px] font-black text-emerald-800 truncate">
            {earn ? `Earn ${earn}` : note}
            {equivalent && <span className="text-[11px] font-bold text-emerald-700/70"> ≈ {equivalent}</span>}
          </span>
          <span className="block text-[10px] font-semibold text-emerald-900/60 truncate">
            Referral commission{earn && note ? ` · ${note}` : ''}
          </span>
        </div>
      </div>
      <span className="text-[10px] font-black text-emerald-800 bg-white/80 border border-emerald-500/20 px-2 py-0.5 rounded-full shrink-0">Refer & earn</span>
    </div>
  );
};
