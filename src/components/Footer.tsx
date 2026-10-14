import React from 'react';

// The official AgentsHQ account on X.
export const OFFICIAL_X_URL = 'https://x.com/_agentshq';

interface FooterProps {
  variant?: 'inline' | 'fixed';
}

export const Footer: React.FC<FooterProps> = ({ variant = 'inline' }) => {
  const content = (
    <div className="w-full flex flex-col items-center justify-center gap-1.5 text-center py-3">
      {/* Contact — official support channels */}
      <div id="contact" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px]">
        <span className="font-bold text-slate-500">Contact:</span>
        <a
          href={OFFICIAL_X_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
          aria-label="AgentsHQ on X (@_agentshq)"
        >
          <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <span>@_agentshq</span>
        </a>
        <span className="text-slate-300">•</span>
        <a href="mailto:agenthq.support@gmail.com" className="text-slate-500 hover:text-slate-700 cursor-pointer underline underline-offset-2">
          agenthq.support@gmail.com
        </a>
      </div>
      <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3">
      <span className="text-[11px] text-slate-400 font-medium">
        Built by <span className="font-bold text-slate-500">SpiriTech Labs</span>
      </span>
      <span className="flex items-center gap-2 text-[11px]">
        <span className="text-slate-300 hidden sm:inline">•</span>
        <a
          href="/terms"
          className="text-slate-400 hover:text-slate-600 font-medium cursor-pointer underline underline-offset-2"
        >
          Terms
        </a>
        <span className="text-slate-300">•</span>
        <a
          href="/privacy-policy"
          className="text-slate-400 hover:text-slate-600 font-medium cursor-pointer underline underline-offset-2"
        >
          Privacy Policy
        </a>
        <span className="text-slate-300">•</span>
        <a
          href="/refund-policy"
          className="text-slate-400 hover:text-slate-600 font-medium cursor-pointer underline underline-offset-2"
        >
          Refunds
        </a>
      </span>
      </div>
    </div>
  );

  if (variant === 'fixed') {
    return (
      <footer className="hidden md:block fixed bottom-0 inset-x-0 z-30 glass-panel !border-b-0 !border-l-0 !border-r-0 !border-t !border-white/60">
        {content}
      </footer>
    );
  }

  return <footer className="mt-auto border-t border-slate-200/70">{content}</footer>;
};

// Big closing footer on the main site: oversized wordmark, links and contact.
export const SiteFooter: React.FC<{ onNavigate?: (tab: 'feed' | 'explore' | 'pricing') => void }> = ({ onNavigate }) => (
  <footer id="site-footer" className="relative mt-16 overflow-hidden bg-[#0b0f19] text-white pb-28 lg:pb-0">
    <div aria-hidden="true" className="glow-pulse absolute -top-40 right-0 w-[28rem] h-[28rem] rounded-full bg-[radial-gradient(circle,rgba(255,77,94,0.22),transparent_65%)]" />
    <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-8">
      <div data-reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="max-w-md">
          <p className="chip-lime inline-flex h-7 px-3 rounded-full items-center text-[11px] font-black">Escrow-protected marketplace</p>
          <p className="mt-4 text-[15px] text-white/70 leading-relaxed">
            Homes, shops, barbers and services from verified agents. Payments are held in AgentsHQ escrow on Hive until you confirm delivery.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm font-bold">
          {onNavigate && (
            <>
              <button type="button" onClick={() => onNavigate('feed')} className="text-left text-white/80 hover:text-[var(--accent)] hover:translate-x-1 cursor-pointer">Home</button>
              <button type="button" onClick={() => onNavigate('explore')} className="text-left text-white/80 hover:text-[var(--accent)] hover:translate-x-1 cursor-pointer">Explore</button>
              <button type="button" onClick={() => onNavigate('pricing')} className="text-left text-white/80 hover:text-[var(--accent)] hover:translate-x-1 cursor-pointer">Pricing</button>
            </>
          )}
          <a href="/terms" className="text-white/80 hover:text-[var(--accent)] transition-colors">Terms</a>
          <a href="/privacy-policy" className="text-white/80 hover:text-[var(--accent)] transition-colors">Privacy Policy</a>
          <a href="/refund-policy" className="text-white/80 hover:text-[var(--accent)] transition-colors">Refund Policy</a>
          <a href={OFFICIAL_X_URL} target="_blank" rel="noopener noreferrer" className="text-white/80 hover:text-[var(--accent)] transition-colors">X @_agentshq</a>
          <a href="mailto:agenthq.support@gmail.com" className="col-span-2 text-white/80 hover:text-[var(--accent)] transition-colors break-all">agenthq.support@gmail.com</a>
        </nav>
      </div>
      {/* Big wordmark: an SVG stretched to exactly the footer's width, so it always fits in
          full on any screen (phones included) instead of being cut off. */}
      <div data-reveal data-wordmark className="mt-10 sm:mt-12 w-full select-none" aria-hidden="true">
        <svg viewBox="0 0 1000 150" className="block w-full h-auto" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="footer-wordmark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="0.55" stopColor="#ff4d5e" stopOpacity="0.85" />
              <stop offset="1" stopColor="#e11d2e" stopOpacity="0.25" />
            </linearGradient>
          </defs>
          <text
            x="500"
            y="122"
            textAnchor="middle"
            textLength="990"
            lengthAdjust="spacingAndGlyphs"
            fill="url(#footer-wordmark)"
            style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 150, fontStretch: '125%', letterSpacing: '-0.01em' }}
          >
            AGENTSHQ
          </text>
        </svg>
      </div>
      <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/50 border-t border-white/10 pt-5">
        <span>© {new Date().getFullYear()} AgentsHQ · Built by SpiriTech Labs</span>
        <span>Receipts recorded on the Hive blockchain</span>
      </div>
    </div>
  </footer>
);
