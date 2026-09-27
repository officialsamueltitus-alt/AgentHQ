import React from 'react';
import { X, Bell, Wallet, Bot, LogOut, ChevronRight, UserCircle2, Headset } from 'lucide-react';
import { Footer } from './Footer';

interface SideMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isGuest: boolean;
  userName?: string;
  onOpenNotificationSettings: () => void;
  onOpenWallet: () => void;
  onOpenAiAgents: () => void;
  onSignOut: () => void;
  onRequireAuth: () => void;
  // Verified accounts only: link to priority WhatsApp/email support.
  prioritySupportHref?: string;
}

export const SideMenu: React.FC<SideMenuProps> = ({
  isOpen,
  onClose,
  isGuest,
  userName,
  onOpenNotificationSettings,
  onOpenWallet,
  onOpenAiAgents,
  onSignOut,
  onRequireAuth,
  prioritySupportHref,
}) => {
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
      <div className="relative w-full max-w-xs h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <UserCircle2 className="w-5 h-5" />
            </div>
            <span className="text-sm font-black text-slate-900 truncate">
              {isGuest ? 'Guest' : userName || 'AgentHQ User'}
            </span>
          </div>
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
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">Settings</span>

          {isGuest ? (
            <button
              type="button"
              onClick={() => go(onRequireAuth)}
              className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span className="text-sm font-bold text-slate-800">Sign in to access settings</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => go(onOpenNotificationSettings)}
                className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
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
                className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-3">
                  <Wallet className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-bold text-slate-800">Wallet</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => go(onOpenAiAgents)}
                className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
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
                  className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-emerald-50 transition-colors cursor-pointer"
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
