import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, RefreshCw } from 'lucide-react';
import { useCurrency, formatMoney, CurrencyCode } from '../utils/currency';

interface CurrencyPickerProps {
  isOpen: boolean;
  onClose: () => void;
}

// Centered currency chooser. Rendered into <body> (a portal) so it sits in the middle of
// the screen — inside the blurred header it would be positioned relative to the header.
export const CurrencyPicker: React.FC<CurrencyPickerProps> = ({ isOpen, onClose }) => {
  const { currency, setCurrency, currencies, convert, ratesUpdatedAt, ratesLive } = useCurrency();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const pick = (code: CurrencyCode) => {
    setCurrency(code);
    onClose();
  };

  const updated = ratesUpdatedAt
    ? new Date(ratesUpdatedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/60 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="currency-picker-title"
    >
      <div
        id="currency-dropdown-menu"
        className="w-full max-w-md max-h-[85vh] flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 animate-in zoom-in-95 fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between p-5 pb-3 border-b border-slate-100">
          <div>
            <h3 id="currency-picker-title" className="text-base font-black text-slate-900">
              Show prices in
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
              <RefreshCw className="w-3 h-3" />
              {ratesLive
                ? `Live exchange rates${updated ? ` · updated ${updated}` : ''}`
                : 'Estimated rates — live rates load when you’re online'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-3 space-y-1.5 overscroll-contain">
          {currencies.map((c) => {
            const selected = c.code === currency;
            return (
              <button
                key={c.code}
                id={`currency-option-${c.code.toLowerCase()}`}
                type="button"
                onClick={() => pick(c.code)}
                aria-pressed={selected}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left border transition-colors cursor-pointer ${
                  selected ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                  {c.flag}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="text-sm font-black text-slate-900">{c.code}</span>
                    <span className="text-xs font-bold text-slate-500">{c.symbol.trim()}</span>
                    {selected && <Check className="w-4 h-4 text-red-600" />}
                  </span>
                  <span className="block text-xs text-slate-600 truncate">
                    {c.name} · {c.region}
                  </span>
                </span>
                <span className="text-right shrink-0">
                  {c.code === 'USD' ? (
                    <span className="block text-[11px] font-bold text-slate-700">{formatMoney(convert(1, 'USD', 'NGN'), 'NGN')}</span>
                  ) : (
                    <span className="block text-[11px] font-bold text-slate-700">{formatMoney(convert(1, 'USD', c.code), c.code)}</span>
                  )}
                  <span className="block text-[10px] text-slate-400">{c.code === 'USD' ? 'per $1 in ₦' : 'per $1'}</span>
                </span>
              </button>
            );
          })}
        </div>

        <p className="px-5 py-3 border-t border-slate-100 text-[10px] text-slate-400">
          Listings keep the currency they were posted in; prices are converted for you, and the original price is
          shown alongside.
        </p>
      </div>
    </div>,
    document.body
  );
};
