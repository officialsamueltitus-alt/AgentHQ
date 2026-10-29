import React from 'react';
import { X, Wallet } from 'lucide-react';
import { WalletSection } from './WalletSection';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="detail-sheet w-full sm:max-w-lg mt-auto sm:my-auto rounded-t-[30px] sm:rounded-[30px] p-4 sm:p-6 animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#e11d2e] text-white flex items-center justify-center">
              <Wallet className="w-[18px] h-[18px]" />
            </div>
            <h3 className="font-display text-[24px] text-[var(--ink)]">Your wallet</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="hdr-icon w-9 h-9 rounded-full bg-white ring-1 ring-slate-900/[0.07] text-slate-600 hover:text-slate-900 hover:rotate-90 flex items-center justify-center transition-all duration-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <WalletSection />
      </div>
    </div>
  );
};
