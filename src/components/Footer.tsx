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
