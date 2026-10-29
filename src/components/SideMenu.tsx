import React from 'react';
import { X, Bell, Wallet, Bot, LogOut, ChevronRight, UserCircle2, Headset, Sun, Moon, ShieldCheck } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { useBodyScrollLock } from '../lib/scrollLock';
import { Footer } from './Footer';
import { categoryIcon } from './categoryIcon';
import type { Category, CategoryItem } from '../types';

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
  // Listing categories (moved here from the header strip).
  categories?: CategoryItem[];
  selectedCategory?: Category;
  categoryCounts?: Record<string, number>;
  onSelectCategory?: (cat: Category) => void;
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
  categories = [],
  selectedCategory = 'all',
  categoryCounts = {},
  onSelectCategory,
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
      <div className="detail-sheet relative w-[calc(100%-1rem)] max-w-[22rem] my-2 mr-2 h-[calc(100%-1rem)] rounded-[30px] overflow-hidden flex flex-col animate-in slide-in-from-right duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] pt-safe pb-safe">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--hairline)] shrink-0">
          {/* Your profile — tap to open it */}
          <button
            type="button"
            onClick={() => go(isGuest ? onRequireAuth : onOpenProfile)}
            className="flex items-center space-x-2.5 min-w-0 text-left rounded-2xl -m-1 p-1 hover:bg-white transition-colors cursor-pointer group"
          >
            {!isGuest && userAvatar ? (
              <img src={userAvatar} alt="" className="w-10 h-10 rounded-full object-cover ring-2 ring-brand-500/40 shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <UserCircle2 className="w-5 h-5" />
              </div>
            )}
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold tracking-[-0.015em] text-slate-900 truncate">
                {isGuest ? 'Guest' : userName || 'AgentsHQ User'}
              </span>
              <span className="block text-[11.5px] font-semibold text-brand-600 group-hover:underline">
                {isGuest ? 'Sign in' : 'View my profile'}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="hdr-icon w-9 h-9 rounded-full bg-white ring-1 ring-slate-900/[0.07] text-slate-600 hover:text-slate-900 hover:rotate-90 flex items-center justify-center transition-all duration-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          {onSelectCategory && categories.length > 0 && (
            <div className="pb-4 mb-2 border-b border-[var(--hairline)]">
              <span className="block text-[13px] font-semibold tracking-[-0.01em] text-slate-900 px-1 pb-2.5">Categories</span>
              <div id="menu-categories" className="grid grid-cols-2 gap-2">
                {categories.map((cat, i) => {
                  const active = selectedCategory === cat.id;
                  const count = (cat.id === 'all' ? categoryCounts.all : categoryCounts[cat.id]) ?? 0;
                  return (
                    <button
                      key={cat.id}
                      id={`cat-filter-${cat.id}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => go(() => onSelectCategory(cat.id))}
                      style={{ animationDelay: `${60 + i * 35}ms` }}
                      className={`rise-in group relative text-left rounded-2xl p-3 min-h-[76px] flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-0.5 ${
                        active ? 'menu-cat-active bg-brand-500/10 ring-1 ring-brand-500/35' : 'bg-white ring-1 ring-[var(--hairline)] hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.5)]'
                      } ${cat.id === 'all' ? 'col-span-2 min-h-0 flex-row items-center' : ''}`}
                    >
                      <span className="flex items-center justify-between gap-2 w-full">
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110 ${
                            active ? 'bg-[#e11d2e] text-white' : 'bg-brand-50 text-brand-700'
                          }`}
                        >
                          {categoryIcon(cat.id, 'w-4 h-4')}
                        </span>
                        {cat.id === 'all' && <span className={`flex-1 text-sm font-semibold truncate ${active ? 'text-brand-700' : 'text-slate-900'}`}>{cat.label}</span>}
                        {typeof count === 'number' && (
                          <span className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full ${active ? 'bg-[#e11d2e] text-white' : 'bg-slate-900/[0.05] text-slate-600'}`}>{count}</span>
                        )}
                      </span>
                      {cat.id !== 'all' && (
                        <span className={`mt-2 text-[13px] font-semibold tracking-[-0.01em] leading-tight line-clamp-2 ${active ? 'text-brand-700' : 'text-slate-900'}`}>
                          {cat.label}
                          {cat.isCustom && <span className={`ml-1 text-[9px] px-1 rounded-full align-middle ${active ? 'bg-white text-brand-700' : 'bg-brand-100 text-brand-700'}`}>Custom</span>}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <span className="block text-[13px] font-semibold tracking-[-0.01em] text-slate-900 px-1 pt-1">Appearance</span>

          {/* Light / dark mode — remembered on this device */}
          <div className="flex items-center justify-between px-3 py-2.5 rounded-xl">
            <span className="flex items-center space-x-3">
              {theme === 'dark' ? <Moon className="w-4 h-4 text-[#ffe4e6]" /> : <Sun className="w-4 h-4 text-brand-600" />}
              <span className="text-sm font-semibold text-slate-800">{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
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
                  theme === 'dark' ? 'left-[calc(100%-2.5rem)] bg-[#ffe4e6]' : 'left-1 bg-[#e11d2e]'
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
                  theme === 'dark' ? 'text-[#0b0f19]' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Moon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <span className="block text-[13px] font-semibold tracking-[-0.01em] text-slate-900 px-1 pt-3">Settings</span>

          {isGuest ? (
            <button
              type="button"
              onClick={() => go(onRequireAuth)}
              className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-white hover:translate-x-1 transition-all duration-300 cursor-pointer"
            >
              <span className="text-sm font-semibold text-slate-800">Sign in to access settings</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => go(onOpenNotificationSettings)}
                className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-white hover:translate-x-1 transition-all duration-300 cursor-pointer"
              >
                <span className="flex items-center space-x-3">
                  <Bell className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-semibold text-slate-800">Notification Settings</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => go(onOpenWallet)}
                className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-white hover:translate-x-1 transition-all duration-300 cursor-pointer"
              >
                <span className="flex items-center space-x-3">
                  <Wallet className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-semibold text-slate-800">Wallet</span>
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
                className="rise-in w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-white hover:translate-x-1 transition-all duration-300 cursor-pointer"
              >
                <span className="flex items-center space-x-3">
                  <Bot className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-semibold text-slate-800">Link AI Agents</span>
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
                    <span className="text-sm font-semibold text-slate-800">Priority Support</span>
                    <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">
                      Verified
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </a>
              )}

              <div className="pt-2 mt-2 border-t border-[var(--hairline)]">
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
        <div className="shrink-0 border-t border-[var(--hairline)]">
          <Footer />
        </div>
      </div>
    </div>
  );
};
