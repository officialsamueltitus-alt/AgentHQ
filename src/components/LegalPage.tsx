import React from 'react';
import { FileText, ShieldCheck, ArrowLeft, Undo2 } from 'lucide-react';
import { TermsContent, PrivacyContent } from './LegalModal';
import { RefundContent } from './RefundPolicy';

export type LegalType = 'terms' | 'privacy' | 'refund';

interface LegalPageProps {
  type: LegalType;
}

const PAGES: Record<LegalType, { title: string; href: string; Icon: typeof FileText; updated: string; intro: string }> = {
  terms: { title: 'Terms of Service', href: '/terms', Icon: FileText, updated: 'September 2026', intro: 'The rules for using AgentsHQ.' },
  privacy: { title: 'Privacy Policy', href: '/privacy-policy', Icon: ShieldCheck, updated: 'September 2026', intro: 'What we collect and how we use it.' },
  refund: { title: 'Refund Policy', href: '/refund-policy', Icon: Undo2, updated: 'October 2026', intro: 'How escrow refunds and disputes work.' },
};

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const page = PAGES[type];
  const goHome = () => {
    window.location.href = '/';
  };

  return (
    <div className="min-h-dvh w-full flex flex-col relative">
      <div className="aurora-canvas" aria-hidden="true" />
      <header className="sticky top-0 z-10 px-2.5 sm:px-5 pt-[max(10px,env(safe-area-inset-top))] pb-2">
        <div className="liquid-glass max-w-3xl mx-auto rounded-full px-3 sm:px-4 py-2 flex items-center justify-between">
          <button type="button" onClick={goHome} className="flex items-center gap-2 cursor-pointer group shrink-0" aria-label="AgentsHQ home">
            <img src="/logo.png" alt="AgentsHQ" className="h-8 w-auto group-hover:scale-105 group-hover:-rotate-3 transition-transform duration-500" />
          </button>
          <button type="button" onClick={goHome} className="btn-ink inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-black cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to AgentsHQ</span>
          </button>
        </div>
      </header>

      <main className="relative flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="rise-in">
          <span className="chip-lime">
            <page.Icon className="w-3.5 h-3.5" /> Last updated {page.updated}
          </span>
          <h1 className="font-display mt-4 text-[38px] sm:text-[60px] text-[var(--ink)]">{page.title}</h1>
          <p className="mt-2 text-[15px] text-[var(--ink-2)]">{page.intro}</p>
        </div>

        <nav aria-label="Policies" className="rise-in segmented mt-6 inline-flex max-w-full overflow-x-auto no-scrollbar [animation-delay:120ms]">
          {(Object.keys(PAGES) as LegalType[]).map((k) => (
            <a key={k} href={PAGES[k].href} aria-current={k === type ? 'page' : undefined} className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold">
              {PAGES[k].title}
            </a>
          ))}
        </nav>

        <div className="mt-6 page-in">
          {type === 'refund' ? (
            <RefundContent />
          ) : (
            <div className="glass-panel rounded-3xl border border-white/70 shadow-sm p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
              {type === 'terms' ? <TermsContent /> : <PrivacyContent />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
