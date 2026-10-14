import React from 'react';
import { FileText, ShieldCheck, ArrowLeft } from 'lucide-react';
import { TermsContent, PrivacyContent } from './LegalModal';

interface LegalPageProps {
  type: 'terms' | 'privacy';
}

const LAST_UPDATED = 'September 2026';

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const isTerms = type === 'terms';

  const goHome = () => {
    window.location.href = '/';
  };

  return (
    <div className="min-h-dvh w-full flex flex-col bg-gradient-to-br from-slate-50 via-white to-brand-50">
      <header className="sticky top-0 z-10 glass-panel !border-t-0 !border-l-0 !border-r-0 !border-b !border-white/60 shadow-xs w-full">
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={goHome}
            className="flex items-center space-x-2 cursor-pointer group shrink-0"
          >
            <img src="/logo.png" alt="AgentsHQ" className="h-8 w-auto group-hover:scale-105 transition-transform" />
          </button>
          <button
            type="button"
            onClick={goHome}
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-600 hover:text-brand-600 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to AgentsHQ</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            {isTerms ? <FileText className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {isTerms ? 'Terms of Service' : 'Privacy Policy'}
            </h1>
            <p className="text-xs text-slate-400">Last updated: {LAST_UPDATED}</p>
          </div>
        </div>

        <div className="glass-panel rounded-3xl border border-white/70 shadow-sm p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
          {isTerms ? <TermsContent /> : <PrivacyContent />}
        </div>
      </main>
    </div>
  );
};
