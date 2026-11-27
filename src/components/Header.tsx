import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Search, Plus, User as UserIcon, Bell, Menu, Sun, Moon } from 'lucide-react';
import { Category, CategoryItem, PosterProfile, AppNotification } from '../types';
import { NotificationCenter } from './NotificationCenter';
import { useCurrency } from '../utils/currency';
import { CurrencyPicker } from './CurrencyPicker';
import { categoryIcon } from './categoryIcon';
import { HiveMark } from './hive/HiveMark';
import { useTheme } from '../lib/theme';

interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: Category;
  setSelectedCategory: (cat: Category) => void;
  onOpenCreate: () => void;
  categories: CategoryItem[];
  postsCount: number;
  activeTab?: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile';
  setActiveTab?: (tab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile') => void;
  currentUser?: PosterProfile;
  likedCount?: number;
  notifications?: AppNotification[];
  onClearNotifications?: () => void;
  onMarkAllAsRead?: () => void;
  onMarkNotificationRead?: (id: string) => void;
  onHeightChange?: (height: number) => void;
  onOpenSideMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  onOpenCreate,
  categories,
  postsCount,
  activeTab = 'feed',
  setActiveTab,
  currentUser,
  likedCount = 0,
  notifications = [],
  onClearNotifications,
  onMarkAllAsRead,
  onMarkNotificationRead,
  onHeightChange,
  onOpenSideMenu,
}) => {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const currencyDropdownRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const { activeConfig } = useCurrency();
  const [theme, setTheme] = useTheme();

  // Flat and see-through at the top of the page (part of the page, as in the reference);
  // frosted glass once the page scrolls under it.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Report the header's real rendered height so the page content can pad itself
  // correctly underneath it (the header is fixed, so it no longer pushes content down
  // on its own — and its height can change, e.g. the category strip wrapping to 2 lines).
  useLayoutEffect(() => {
    if (!headerRef.current || !onHeightChange) return;
    const el = headerRef.current;
    const report = () => onHeightChange(el.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const goTab = (tab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile') => {
    if (!setActiveTab) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const navItems: { id: NavId; label: string }[] = [
    { id: 'feed', label: 'Home' },
    { id: 'explore', label: 'Explore' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'liked', label: 'Saved' },
  ];

  const searchBox = (id: string, placeholder: string) => (
    <div className="relative group/search">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-slate-400 group-focus-within/search:text-brand-500 transition-colors pointer-events-none" />
      <input
        id={id}
        type="text"
        placeholder={placeholder}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="hdr-search w-full h-9 lg:h-10 pl-9 pr-12 text-[13px] rounded-full bg-white ring-1 ring-slate-900/[0.07] border border-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-brand-500/30 focus:shadow-[0_0_0_4px_rgba(255,77,94,0.12)] transition-all duration-300"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => setSearchQuery('')}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full text-[11px] font-bold text-slate-500 hover:text-slate-900 hover:bg-slate-900/5 cursor-pointer"
        >
          Clear
        </button>
      )}
    </div>
  );

  // Round white icon buttons with a hairline ring, as in the reference layout.
  const iconBtn =
    'hdr-icon relative w-9 h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center bg-white text-slate-600 ring-1 ring-slate-900/[0.07] shadow-[0_4px_10px_-6px_rgba(15,23,42,0.35)] hover:text-slate-950 hover:-translate-y-px transition-all duration-300 cursor-pointer shrink-0';

  const profileActive = activeTab === 'profile';

  // One row: logo + name · (desktop) text links · search · round icon buttons · (desktop) Post.
  return (
    <header ref={headerRef} className="fixed top-0 inset-x-0 z-40 px-2 sm:px-4 lg:px-7 pt-[max(8px,env(safe-area-inset-top))] lg:pt-4 pb-1.5 pointer-events-none pl-safe pr-safe">
      <div
        id="app-header-shell"
        data-scrolled={scrolled ? 'true' : 'false'}
        className={`pointer-events-auto max-w-7xl mx-auto rounded-2xl lg:rounded-full h-14 lg:h-16 pl-2.5 pr-1.5 sm:pl-3.5 sm:pr-2 lg:pl-5 lg:pr-2.5 flex items-center gap-1.5 sm:gap-3 border transition-[background-color,box-shadow,border-color,backdrop-filter] duration-500 ${
          scrolled ? 'liquid-glass' : 'hdr-flat border-transparent'
        }`}
      >
        <button type="button" onClick={() => goTab('feed')} className="flex items-center gap-2 shrink-0 cursor-pointer group" aria-label="AgentsHQ home">
          <img src="/logo.png" alt="AgentsHQ" className="h-7 sm:h-8 w-auto group-hover:rotate-[-6deg] group-hover:scale-105 transition-transform duration-500" />
          <span id="header-wordmark" className="hidden sm:inline lg:hidden xl:inline font-display text-[18px] lg:text-[19px] !font-bold !tracking-[-0.035em] text-[var(--ink)]">
            AgentsHQ
          </span>
        </button>

        {setActiveTab && <TextNav items={navItems} active={activeTab} likedCount={likedCount} onSelect={goTab} />}

        <div className="flex-1 min-w-0 lg:flex-none lg:w-40 xl:w-56 lg:focus-within:w-56 xl:focus-within:w-72 transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:ml-auto lg:ml-0">
          {searchBox('input-global-search', 'Search AgentsHQ…')}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {onOpenSideMenu && (
            <button
              id="btn-header-categories"
              type="button"
              onClick={onOpenSideMenu}
              className={`${iconBtn} hidden lg:flex ${selectedCategory !== 'all' ? '!text-brand-600 !ring-brand-500/30' : ''}`}
              aria-label={selectedCategory === 'all' ? 'Choose a category' : `Category: ${categories.find((c) => c.id === selectedCategory)?.label || ''}`}
              title={selectedCategory === 'all' ? 'Categories' : categories.find((c) => c.id === selectedCategory)?.label || 'Categories'}
            >
              {categoryIcon(selectedCategory, 'w-[17px] h-[17px]')}
            </button>
          )}

          <div className="relative" ref={currencyDropdownRef}>
            <button
              id="btn-header-currency"
              type="button"
              onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
              className="hdr-icon h-9 lg:h-10 min-w-9 lg:min-w-10 px-2 sm:px-2.5 rounded-full inline-flex items-center justify-center gap-1 bg-white ring-1 ring-slate-900/[0.07] shadow-[0_4px_10px_-6px_rgba(15,23,42,0.35)] text-slate-700 text-xs font-bold hover:-translate-y-px transition-all duration-300 cursor-pointer"
              title={`Current Currency: ${activeConfig.name} (${activeConfig.code})`}
              aria-label="Change currency"
            >
              {activeConfig.code === 'HIVE' ? (
                <span className="w-[18px] h-[18px] rounded-md bg-[#e11d2e] flex items-center justify-center">
                  <HiveMark tone="black" className="w-2.5 h-2.5" />
                </span>
              ) : (
                <span className="text-[15px] leading-none">{activeConfig.flag}</span>
              )}
              <span className="font-bold text-slate-800 hidden sm:inline">{activeConfig.code}</span>
            </button>
            <CurrencyPicker isOpen={isCurrencyOpen} onClose={() => setIsCurrencyOpen(false)} />
          </div>

          <button
            id="btn-header-notifications"
            type="button"
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className={iconBtn}
            title="Notifications"
            aria-label="View notifications"
          >
            <Bell className="w-[17px] h-[17px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 bg-[var(--brand)] text-white text-[8px] font-black rounded-full flex items-center justify-center ring-2 ring-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <NotificationCenter
            isOpen={isNotificationsOpen}
            onClose={() => setIsNotificationsOpen(false)}
            notifications={notifications}
            onMarkAllAsRead={() => {
              onMarkAllAsRead?.();
            }}
            onMarkNotificationRead={onMarkNotificationRead}
            onSelectNotification={(notif) => {
              if (onMarkNotificationRead) onMarkNotificationRead(notif.id);
            }}
          />

          <button
            id="btn-header-theme"
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className={`${iconBtn} hidden sm:flex lg:hidden xl:flex overflow-hidden`}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <Sun className={`absolute w-[17px] h-[17px] transition-all duration-500 ${theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-50 opacity-0'}`} />
            <Moon className={`absolute w-[16px] h-[16px] transition-all duration-500 ${theme === 'dark' ? '-rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
          </button>

          {setActiveTab && (
            <button
              id="desktop-nav-profile"
              type="button"
              aria-pressed={profileActive}
              onClick={() => goTab('profile')}
              className={`${iconBtn} hidden lg:flex overflow-hidden ${profileActive ? '!ring-2 !ring-brand-500/60' : ''}`}
              title="Your profile"
              aria-label="Your profile"
            >
              {currentUser?.avatar ? <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" /> : <UserIcon className="w-[17px] h-[17px]" />}
            </button>
          )}

          {onOpenSideMenu && (
            <button id="btn-header-side-menu" type="button" onClick={onOpenSideMenu} className={iconBtn} title="Menu" aria-label="Open menu">
              <Menu className="w-[17px] h-[17px]" />
            </button>
          )}

          <button
            id="btn-header-post"
            type="button"
            onClick={onOpenCreate}
            className="glass-button-primary ml-1 hidden lg:inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full active:scale-95 text-white cursor-pointer shrink-0 whitespace-nowrap"
            title="Post a Shop, Home, Barber, or Service"
            aria-label="Post listing"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span className="text-[13px] font-semibold">Post</span>
          </button>
        </div>
      </div>
    </header>
  );
};

type NavId = 'feed' | 'explore' | 'pricing' | 'liked' | 'profile';

// Plain text links, as in the reference. A small red dot glides under the active page.
const TextNav: React.FC<{ items: { id: NavId; label: string }[]; active: NavId; likedCount: number; onSelect: (id: NavId) => void }> = ({ items, active, likedCount, onSelect }) => {
  const wrap = useRef<HTMLDivElement>(null);
  const [dot, setDot] = useState<number | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector<HTMLButtonElement>(`[data-nav="${active}"]`);
      setDot(el ? el.offsetLeft + el.offsetWidth / 2 : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [active, likedCount]);
  return (
    <nav ref={wrap} aria-label="Main" className="relative hidden lg:flex items-center gap-1 ml-auto mr-1">
      {dot !== null && (
        <span
          aria-hidden="true"
          className="nav-dot absolute -bottom-1 w-1.5 h-1.5 -ml-[3px] rounded-full bg-brand-500 transition-all duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
          style={{ left: dot }}
        />
      )}
      {items.map((n) => (
        <button
          key={n.id}
          id={`desktop-nav-${n.id}`}
          data-nav={n.id}
          type="button"
          aria-pressed={active === n.id}
          onClick={() => onSelect(n.id)}
          className={`relative inline-flex items-center gap-1.5 px-3 h-9 rounded-full text-[13.5px] font-medium tracking-[-0.01em] transition-colors duration-300 cursor-pointer ${
            active === n.id ? 'text-[var(--ink)] font-semibold tab-active' : 'text-slate-500 hover:text-[var(--ink)]'
          }`}
        >
          <span>{n.label}</span>
          {n.id === 'liked' && likedCount > 0 && <span className="px-1.5 rounded-full bg-brand-500/10 text-brand-600 text-[10px] font-bold">{likedCount}</span>}
        </button>
      ))}
    </nav>
  );
};
