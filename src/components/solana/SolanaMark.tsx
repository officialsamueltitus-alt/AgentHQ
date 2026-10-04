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

// Status chip shared by the pay screen and order list.
export const ORDER_STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Awaiting payment', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirming: { label: 'Confirming on Solana', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  paid: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  shipped: { label: 'Sent', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  delivered: { label: 'Delivered', cls: 'bg-emerald-600 text-white border-emerald-600' },
  expired: { label: 'Expired', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  cancelled: { label: 'Cancelled', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const OrderStatusChip: React.FC<{ status: string }> = ({ status }) => {
  const s = ORDER_STATUS[status] || ORDER_STATUS.pending;
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wide ${s.cls}`}>{s.label}</span>;
};
