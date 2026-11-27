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

// Big closing footer on the main site: link columns, contact and the faint oversized wordmark.
// On desktop it sits as a rounded dark panel under the page sheet.
export const SiteFooter: React.FC<{ onNavigate?: (tab: 'feed' | 'explore' | 'pricing') => void }> = ({ onNavigate }) => {
  const link = 'text-white/75 hover:text-white hover:translate-x-0.5 transition-all duration-300 cursor-pointer text-left';
  return (
    <footer id="site-footer" className="site-footer relative mt-16 overflow-hidden bg-[#0b0f19] text-white pb-28 lg:pb-0 lg:mx-4 lg:mb-4 lg:mt-4 lg:rounded-[40px]">
      <div aria-hidden="true" className="glow-pulse absolute -top-40 right-0 w-[28rem] h-[28rem] rounded-full bg-[radial-gradient(circle,rgba(255,77,94,0.22),transparent_65%)]" />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-8">
        <div data-reveal className="grid grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr] gap-x-8 gap-y-10">
          <div className="col-span-2 lg:col-span-1 max-w-sm">
            <span className="inline-flex items-center gap-2 h-8 pl-1 pr-3 rounded-full bg-white/[0.07] ring-1 ring-white/10 text-[12px] font-semibold text-white/85">
              <span className="w-6 h-6 rounded-full bg-[#e11d2e] flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                  <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </span>
              Escrow-protected marketplace
            </span>
            <p className="mt-4 text-[14.5px] text-white/65 leading-relaxed">
              Homes, land, shops, barbers and services from verified agents. Pay in naira or Hive. The money is held in AgentsHQ escrow until you confirm delivery.
            </p>
          </div>

          <nav aria-label="Marketplace" className="flex flex-col gap-2.5 text-[14px] font-medium">
            <span className="text-[12px] font-semibold text-white/40 mb-1">Marketplace</span>
            {onNavigate ? (
              <>
                <button type="button" onClick={() => onNavigate('feed')} className={link}>Home</button>
                <button type="button" onClick={() => onNavigate('explore')} className={link}>Explore</button>
                <button type="button" onClick={() => onNavigate('pricing')} className={link}>Pricing</button>
              </>
            ) : (
              <a href="/" className={link}>Home</a>
            )}
          </nav>

          <nav aria-label="Policies" className="flex flex-col gap-2.5 text-[14px] font-medium">
            <span className="text-[12px] font-semibold text-white/40 mb-1">Policies</span>
            <a href="/terms" className={link}>Terms</a>
            <a href="/privacy-policy" className={link}>Privacy Policy</a>
            <a href="/refund-policy" className={link}>Refund Policy</a>
          </nav>

          <div className="col-span-2 lg:col-span-1 flex flex-col gap-2.5 text-[14px] font-medium">
            <span className="text-[12px] font-semibold text-white/40 mb-1">Contact</span>
            <a href={OFFICIAL_X_URL} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-2`}>
              <span className="w-8 h-8 rounded-full bg-white/[0.07] ring-1 ring-white/10 flex items-center justify-center">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </span>
              X @_agentshq
            </a>
            <a href="mailto:agenthq.support@gmail.com" className={`${link} inline-flex items-center gap-2 break-all`}>
              <span className="w-8 h-8 shrink-0 rounded-full bg-white/[0.07] ring-1 ring-white/10 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </span>
              agenthq.support@gmail.com
            </a>
          </div>
        </div>

        {/* Big wordmark: an SVG stretched to exactly the footer's width, so it always fits in
            full on any screen (phones included) instead of being cut off. */}
        <div data-reveal data-wordmark className="mt-10 sm:mt-14 mb-1 w-full select-none pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 1000 150" className="block w-full h-auto" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="footer-wordmark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.11" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0.04" />
              </linearGradient>
            </defs>
            <text
              x="500"
              y="122"
              textAnchor="middle"
              textLength="990"
              lengthAdjust="spacingAndGlyphs"
              fill="url(#footer-wordmark)"
              style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 160, letterSpacing: '-0.05em' }}
            >
              AgentsHQ
            </text>
          </svg>
        </div>
        <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-white/45 border-t border-white/10 pt-5">
          <span>© {new Date().getFullYear()} AgentsHQ · Built by SpiriTech Labs</span>
          <span>Receipts recorded on the Hive blockchain</span>
        </div>
      </div>
    </footer>
  );
};
