import React from 'react';
import { Sparkles } from 'lucide-react';
import { ListingPost } from '../types';
import { useCurrency, formatMoney } from '../utils/currency';

// What a promoter earns for bringing a buyer/tenant/client — shown so the amount is clear
// at a glance: "Earn ₦50,000", with the equivalent in the visitor's currency and any note.
export const CommissionBanner: React.FC<{ post: ListingPost; variant?: 'card' | 'detail' }> = ({ post, variant = 'card' }) => {
  const { currency, convert } = useCurrency();
  const amount = post.affiliateCommissionAmount;
  const code = post.affiliateCommissionCurrency;

  if (!(amount && amount > 0 && code) && !post.affiliateCommission) return null;

  const earn = amount && code ? formatMoney(amount, code) : null;
  const equivalent = amount && code && currency !== code ? formatMoney(convert(amount, code, currency), currency) : null;
  const note = post.affiliateCommission;

  if (variant === 'detail') {
    return (
      <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/60">
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-wider text-amber-800">Affiliate commission</p>
            {earn ? (
              <p className="text-xl font-black text-emerald-700 leading-tight">
                Earn {earn}
                {equivalent && <span className="text-sm font-bold text-emerald-800/80"> ≈ {equivalent}</span>}
              </p>
            ) : (
              <p className="text-base font-black text-emerald-700">{note}</p>
            )}
            <p className="text-xs text-amber-900 mt-1">
              Paid by the poster to anyone who brings a paying buyer, tenant or client for this listing.
              {earn && note ? ` ${note}.` : ''}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-2.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/60 flex items-center justify-between gap-2 shadow-2xs">
      <div className="flex items-center gap-1.5 min-w-0">
        <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
        <div className="min-w-0 leading-tight">
          <span className="block text-sm font-black text-emerald-700 truncate">
            {earn ? `Earn ${earn}` : note}
            {equivalent && <span className="text-[11px] font-bold text-emerald-800/80"> ≈ {equivalent}</span>}
          </span>
          <span className="block text-[10px] font-bold text-amber-800 truncate">
            Affiliate commission{earn && note ? ` · ${note}` : ''}
          </span>
        </div>
      </div>
      <span className="text-[10px] font-black uppercase text-amber-900 bg-amber-200/90 px-2 py-0.5 rounded-md shrink-0">
        Earn Bounty
      </span>
    </div>
  );
};
