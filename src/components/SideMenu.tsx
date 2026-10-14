import React from 'react';
import { X, Bell, Wallet, Bot, LogOut, ChevronRight, UserCircle2, Headset, Sun, Moon, ShieldCheck } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { useBodyScrollLock } from '../lib/scrollLock';
import { Footer } from './Footer';

interface SideMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isGuest: boolean;
  userName?: string;
  onOpenNotificationSettings: () => void;
  onOpenWallet: () => void;
  onOpenAiAgents: () => void;
  // Opens your own profile page.
  onOpenProfile: () => void;
  userAvatar?: string;
  onSignOut: () => void;
  onRequireAuth: () => void;
  // Verified accounts only: link to priority WhatsApp/email support.
  prioritySupportHref?: string;
  // AgentsHQ admins only: opens the escrow admin console.
  onOpenAdmin?: () => void;
}

export const SideMenu: React.FC<SideMenuProps> = ({
  isOpen,
  onClose,
  isGuest,
  userName,
  onOpenNotificationSettings,
  onOpenWallet,
  onOpenAiAgents,
  onOpenProfile,
  userAvatar,
  onSignOut,
  onRequireAuth,
  prioritySupportHref,
  onOpenAdmin,
}) => {
  const [theme, setTheme] = useTheme();
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const go = (action: () => void) => {
    action();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-[calc(100%-1rem)] max-w-xs my-2 mr-2 h-[calc(100%-1rem)] glass-panel rounded-[28px] overflow-hidden flex flex-col animate-in slide-in-from-right duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] pt-safe pb-safe">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 shrink-0">
          {/* Your profile — tap to open it */}
          <button
            type="button"
            onClick={() => go(isGuest ? onRequireAuth : onOpenProfile)}
            className="flex items-center space-x-2.5 min-w-0 text-left rounded-xl -m-1 p-1 hover:bg-slate-50 transition-colors cursor-pointer group"
          >
            {!isGuest && userAvatar ? (
              <img src={userAvatar} alt="" className="w-10 h-10 rounded-full object-cover ring-2 ring-brand-500/40 shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <UserCircle2 className="w-5 h-5" />
              </div>
            )}
            <span className="min-w-0">
              <span className="block text-sm font-black text-slate-900 truncate">
                {isGuest ? 'Guest' : userName || 'AgentsHQ User'}
              </span>
              <span className="block text-[11px] font-bold text-brand-600 group-hover:underline">
                {isGuest ? 'Sign in' : 'View my profile'}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">Appearance</span>

          {/* Light / dark mode — remembered on this device */}
          <div className="flex items-center justify-between px-3 py-2.5 rounded-xl">
            <span className="flex items-center space-x-3">
              {theme === 'dark' ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              <span className="text-sm font-bold text-slate-800">{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
            </span>
            <div
              role="radiogroup"
              aria-label="Colour theme"
              className="relative flex items-center p-1 rounded-full bg-slate-100 border border-slate-200"
            >
              {/* sliding thumb */}
              <span
                aria-hidden="true"
                className={`absolute top-1 bottom-1 w-9 rounded-full shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1.2,0.36,1)] ${
                  theme === 'dark' ? 'left-[calc(100%-2.5rem)] bg-indigo-500' : 'left-1 bg-amber-400'
                }`}
              />
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'light'}
                aria-label="Light mode"
                onClick={() => setTheme('light')}
                className={`relative z-10 w-9 h-7 flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                  theme === 'light' ? 'text-white' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'dark'}
                aria-label="Dark mode"
                onClick={() => setTheme('dark')}
                className={`relative z-10 w-9 h-7 flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                  theme === 'dark' ? 'text-white' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Moon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 pt-3">Settings</span>

          {isGuest ? (
            <button
              type="button"
              onClick={() => go(onRequireAuth)}
              className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-brand-50 hover:translate-x-1 transition-all duration-300 cursor-pointer"
            >
              <span className="text-sm font-bold text-slate-800">Sign in to access settings</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => go(onOpenNotificationSettings)}
                className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-brand-50 hover:translate-x-1 transition-all duration-300 cursor-pointer"
              >
                <span className="flex items-center space-x-3">
                  <Bell className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-bold text-slate-800">Notification Settings</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => go(onOpenWallet)}
                className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-brand-50 hover:translate-x-1 transition-all duration-300 cursor-pointer"
              >
                <span className="flex items-center space-x-3">
                  <Wallet className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-bold text-slate-800">Wallet</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {onOpenAdmin && (
                <button
                  id="menu-escrow-admin"
                  type="button"
                  onClick={() => go(onOpenAdmin)}
                  className="rise-in btn-ink w-full flex items-center justify-between px-3 py-3 rounded-xl hover:translate-x-1 cursor-pointer"
                >
                  <span className="flex items-center space-x-3">
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    <span className="text-sm font-bold">Escrow admin</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-white/60" />
                </button>
              )}

              <button
                type="button"
                onClick={() => go(onOpenAiAgents)}
                className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-brand-50 hover:translate-x-1 transition-all duration-300 cursor-pointer"
              >
                <span className="flex items-center space-x-3">
                  <Bot className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-bold text-slate-800">Link AI Agents</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {prioritySupportHref && (
                <a
                  href={prioritySupportHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-emerald-50 hover:translate-x-1 transition-all duration-300 cursor-pointer"
                >
                  <span className="flex items-center space-x-3">
                    <Headset className="w-4 h-4 text-emerald-600" />
                    <span className="text-sm font-bold text-slate-800">Priority Support</span>
                    <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">
                      Verified
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </a>
              )}

              <div className="pt-2 mt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => go(onSignOut)}
                  className="w-full flex items-center space-x-3 px-3 py-3 rounded-xl hover:bg-red-50 transition-colors cursor-pointer text-red-600"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm font-bold">Sign Out</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-slate-100">
          <Footer />
        </div>
      </div>
    </div>
  );
};
