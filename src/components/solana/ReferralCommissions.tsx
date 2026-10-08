import React, { useEffect, useState } from 'react';
import { Sparkles, ExternalLink, Loader2 } from 'lucide-react';
import { myCommissions, Commission } from '../../lib/referrals';

const STATUS: Record<Commission['status'], { label: string; cls: string }> = {
  pending: { label: 'Waiting for release', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  paid: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  no_wallet: { label: 'Lost: no payout address', cls: 'bg-red-50 text-red-700 border-red-200' },
  forfeited: { label: 'Not payable', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  too_small: { label: 'Too small to send', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  refunded: { label: 'Order refunded', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

// Commissions earned from people who bought through this user's referral links.
export const ReferralCommissions: React.FC = () => {
  const [list, setList] = useState<Commission[] | null>(null);
  useEffect(() => {
    myCommissions().then((r) => setList(r.ok && r.commissions ? r.commissions : []));
  }, []);
  if (list && !list.length) return null;
  return (
    <section id="referral-commissions" className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <Sparkles className="w-4 h-4" />
        </div>
        <div>
          <p className="text-xs font-black text-slate-900">Referral commissions</p>
          <p className="text-[11px] text-slate-500">Paid automatically to your wallet when a sale you referred is released.</p>
        </div>
      </div>
      {!list ? (
        <div className="flex justify-center py-4 text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" />
        </div>
      ) : (
        list.map((c) => (
          <div key={c.id} className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-100">
            {c.listingImage ? <img src={c.listingImage} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" /> : <div className="w-10 h-10 rounded-lg bg-slate-100 shrink-0" />}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate">{c.listingTitle}</p>
              <p className="text-[11px] text-slate-500">
                {c.commissionLabel} · {c.amount} {c.token}
                {c.explorer && (
                  <a href={c.explorer} target="_blank" rel="noopener noreferrer" className="ml-1.5 inline-flex items-center gap-0.5 font-bold text-violet-700">
                    tx <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </p>
            </div>
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black shrink-0 ${STATUS[c.status].cls}`}>{STATUS[c.status].label}</span>
          </div>
        ))
      )}
    </section>
  );
};
