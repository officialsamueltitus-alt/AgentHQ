import React from 'react';

interface FooterProps {
  variant?: 'inline' | 'fixed';
}

export const Footer: React.FC<FooterProps> = ({ variant = 'inline' }) => {
  const content = (
    <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 text-center py-3">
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
