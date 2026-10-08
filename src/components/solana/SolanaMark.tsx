import React from 'react';

// The Solana mark (three slanted bars), drawn inline so it needs no image request.
export const SolanaMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 397.7 311.7" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="sol-grad" x1="360.88" y1="351.46" x2="141.21" y2="-69.29" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#00FFA3" />
        <stop offset="1" stopColor="#DC1FFF" />
      </linearGradient>
    </defs>
    <path fill="url(#sol-grad)" d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1l62.7-62.7z" />
    <path fill="url(#sol-grad)" d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1L64.6 3.8z" />
    <path fill="url(#sol-grad)" d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1l-62.7-62.7z" />
  </svg>
);

// The Hive mark (red hexagon "H"-style logo), inline.
// The official Hive blockchain logo (current mark, as published in Simple Icons'
// "hive_blockchain"), in Hive red.
export const HiveMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#E31337"
      d="M6.076 1.637a.103.103 0 00-.09.05L.014 11.95a.102.102 0 000 .104l6.039 10.26c.04.068.14.068.18 0l5.972-10.262a.102.102 0 00-.002-.104L6.166 1.687a.103.103 0 00-.09-.05zm2.863 0c-.079 0-.13.085-.09.154l5.186 8.967a.105.105 0 00.09.053h3.117c.08 0 .13-.088.09-.157l-5.186-8.966a.104.104 0 00-.09-.051H8.94zm5.891 0a.102.102 0 00-.088.154L20.656 12l-5.914 10.209a.102.102 0 00.088.154h3.123a.1.1 0 00.088-.05l5.945-10.262a.1.1 0 000-.102L18.041 1.688a.1.1 0 00-.088-.051H14.83zm-.79 11.7a.1.1 0 00-.089.052l-5.101 8.82c-.04.069.01.154.09.154h3.117a.104.104 0 00.09-.05l5.1-8.82a.103.103 0 00-.09-.155h-3.118z"
    />
  </svg>
);

// Status chip shared by the pay screen and order list.
export const ORDER_STATUS: Record<string, { label: string; cls: string }> = {
  awaiting_payment: { label: 'Awaiting payment', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirming: { label: 'Confirming on-chain', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  held: { label: 'Held in escrow', cls: 'bg-violet-50 text-violet-800 border-violet-200' },
  disputed: { label: 'In dispute', cls: 'bg-red-50 text-red-700 border-red-200' },
  releasing: { label: 'Releasing', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  released: { label: 'Completed', cls: 'bg-emerald-600 text-white border-emerald-600' },
  refunding: { label: 'Refunding', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  refunded: { label: 'Refunded', cls: 'bg-slate-700 text-white border-slate-700' },
  payout_failed: { label: 'Payout retry needed', cls: 'bg-orange-50 text-orange-800 border-orange-200' },
  expired: { label: 'Expired', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  cancelled: { label: 'Cancelled', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const OrderStatusChip: React.FC<{ status: string }> = ({ status }) => {
  const s = ORDER_STATUS[status] || ORDER_STATUS.awaiting_payment;
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wide ${s.cls}`}>{s.label}</span>;
};
