import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, RefreshCw } from 'lucide-react';
import { useCurrency, formatMoney, CurrencyCode } from '../utils/currency';
import { useBodyScrollLock } from '../lib/scrollLock';
import { HiveMark } from './hive/HiveMark';

interface CurrencyPickerProps {
  isOpen: boolean;
  onClose: () => void;
}

// Centered currency chooser. Rendered into <body> (a portal) so it sits in the middle of
// the screen — inside the blurred header it would be positioned relative to the header.
export const CurrencyPicker: React.FC<CurrencyPickerProps> = ({ isOpen, onClose }) => {
  const { currency, setCurrency, currencies, convert, ratesUpdatedAt, ratesLive, hiveLive, hiveUsd, hiveUpdatedAt } = useCurrency();

  useBodyScrollLock(isOpen);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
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
        className="w-full max-w-md max-h-[85dvh] flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 animate-in zoom-in-95 fade-in duration-200"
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
          {[...currencies.filter((c) => c.code === 'HIVE'), ...currencies.filter((c) => c.code !== 'HIVE')].map((c) => {
            const selected = c.code === currency;
            const isHive = c.code === 'HIVE';
            const disabled = isHive && !hiveLive;
            return (
              <button
                key={c.code}
                id={`currency-option-${c.code.toLowerCase()}`}
                type="button"
                disabled={disabled}
                onClick={() => pick(c.code)}
                aria-pressed={selected}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  selected ? 'border-brand-300 bg-brand-50' : isHive ? 'border-[#e11d2e]/20 bg-[linear-gradient(120deg,#fff1f2,#ffffff)] hover:-translate-y-0.5' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span className="text-2xl leading-none shrink-0 w-7 flex justify-center" aria-hidden="true">
                  {isHive ? (
                    <span className="w-7 h-7 rounded-lg bg-[#e11d2e] flex items-center justify-center">
                      <HiveMark tone="black" className="w-4 h-4" />
                    </span>
                  ) : (
                    c.flag
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="text-sm font-black text-slate-900">{c.code}</span>
                    {!isHive && <span className="text-xs font-bold text-slate-500">{c.symbol.trim()}</span>}
                    {isHive && <span className="text-[9px] font-black uppercase tracking-wider text-[#e11d2e] bg-[#ffe4e6] px-1.5 py-0.5 rounded-full">Live</span>}
                    {selected && <Check className="w-4 h-4 text-brand-600" />}
                  </span>
                  <span className="block text-xs text-slate-600 truncate">
                    {isHive ? (hiveLive ? `Hive · market price, updated ${hiveUpdatedAt ? new Date(hiveUpdatedAt).toLocaleTimeString(undefined, { timeStyle: 'short' }) : 'just now'}` : 'Hive · live price unavailable right now') : `${c.name} · ${c.region}`}
                  </span>
                </span>
                <span className="text-right shrink-0">
                  {isHive ? (
                    hiveLive && hiveUsd ? (
                      <>
                        <span className="block text-[11px] font-bold text-slate-700">${hiveUsd.toLocaleString('en-US', { maximumFractionDigits: 4 })}</span>
                        <span className="block text-[10px] text-slate-400">per HIVE · {formatMoney(convert(1, 'USD', 'NGN') * hiveUsd, 'NGN')}</span>
                      </>
                    ) : (
                      <span className="block text-[10px] text-slate-400">—</span>
                    )
                  ) : c.code === 'USD' ? (
                    <>
                      <span className="block text-[11px] font-bold text-slate-700">{formatMoney(convert(1, 'USD', 'NGN'), 'NGN')}</span>
                      <span className="block text-[10px] text-slate-400">per $1 in ₦</span>
                    </>
                  ) : (
                    <>
                      <span className="block text-[11px] font-bold text-slate-700">{formatMoney(convert(1, 'USD', c.code), c.code)}</span>
                      <span className="block text-[10px] text-slate-400">per $1</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <p className="px-5 py-3 border-t border-slate-100 text-[10px] text-slate-400">
          Listings keep the currency they were posted in; prices are converted for you at live rates, and the original
          price is shown alongside. HIVE prices follow the live market and refresh every minute.
        </p>
      </div>
    </div>,
    document.body
  );
};
