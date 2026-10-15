import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { 
  
  Search, 
  Plus, 
  Home as HomeIcon, 
  Compass,
  Bookmark,
  User as UserIcon,
  Bell,
  Menu,
  ChevronDown,
  ShieldCheck
} from 'lucide-react';
import { Category, CategoryItem, PosterProfile, AppNotification } from '../types';
import { NotificationCenter } from './NotificationCenter';
import { useCurrency } from '../utils/currency';
import { CurrencyPicker } from './CurrencyPicker';
import { categoryIcon } from './categoryIcon';
import { HiveMark } from './hive/HiveMark';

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

  const navItems = [
    { id: 'feed' as const, label: 'Home', icon: <HomeIcon className="w-3.5 h-3.5" /> },
    { id: 'explore' as const, label: 'Explore', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'pricing' as const, label: 'Pricing', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'liked' as const, label: 'Saved', icon: <Bookmark className="w-3.5 h-3.5" /> },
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
        className="w-full h-9 pl-9 pr-12 text-[13px] rounded-full bg-slate-900/[0.045] border border-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-500/25 focus:shadow-[0_0_0_3px_rgba(255,77,94,0.15)] transition-all duration-300"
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
    'hdr-icon relative w-9 h-9 rounded-full flex items-center justify-center bg-white text-slate-600 ring-1 ring-slate-900/[0.07] shadow-[0_4px_10px_-6px_rgba(15,23,42,0.35)] hover:text-slate-950 hover:-translate-y-px transition-all duration-300 cursor-pointer shrink-0';

  // One slim row: logo · (desktop) nav links · search · currency · notifications · menu · (desktop) Post.
  return (
    <header ref={headerRef} className="fixed top-0 inset-x-0 z-40 px-2 sm:px-4 pt-[max(8px,env(safe-area-inset-top))] pb-1.5 pointer-events-none pl-safe pr-safe">
      <div id="app-header-shell" className="liquid-glass pointer-events-auto max-w-7xl mx-auto rounded-2xl lg:rounded-full h-14 pl-2.5 pr-1.5 sm:pl-3.5 sm:pr-2 flex items-center gap-1.5 sm:gap-3">
        <button type="button" onClick={() => goTab('feed')} className="flex items-center shrink-0 cursor-pointer group" aria-label="AgentsHQ home">
          <img src="/logo.png" alt="AgentsHQ" className="h-7 sm:h-8 w-auto group-hover:scale-105 transition-transform duration-500" />
          <span id="header-wordmark" className="hidden xl:inline ml-2 font-display text-[19px] !font-bold text-[var(--ink)]">
            AgentsHQ
          </span>
        </button>

        {setActiveTab && (
          <PillNav
            items={[...navItems.map((n) => ({ ...n, icon: null })), { id: 'profile' as const, label: 'Profile', icon: null }]}
            active={activeTab}
            likedCount={likedCount}
            onSelect={goTab}
          />
        )}

        <div className="flex-1 min-w-0 lg:max-w-xs lg:ml-auto">{searchBox('input-global-search', 'Search AgentsHQ…')}</div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {onOpenSideMenu && (
            <button
              id="btn-header-categories"
              type="button"
              onClick={onOpenSideMenu}
              className={`${iconBtn} hidden lg:flex ${selectedCategory !== 'all' ? 'text-brand-600 bg-brand-500/10' : ''}`}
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
              className="hdr-icon h-9 min-w-9 px-2 sm:px-2.5 rounded-full inline-flex items-center justify-center gap-1 bg-white ring-1 ring-slate-900/[0.07] shadow-[0_4px_10px_-6px_rgba(15,23,42,0.35)] text-slate-700 text-xs font-bold hover:-translate-y-px transition-all duration-300 cursor-pointer"
              title={`Current Currency: ${activeConfig.name} (${activeConfig.code})`}
              aria-label="Change currency"
            >
              {activeConfig.code === 'HIVE' ? (
                <span className="w-[18px] h-[18px] rounded-md bg-[#e11d2e] flex items-center justify-center">
                  <HiveMark className="w-2.5 h-2.5" />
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
              <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 bg-[var(--brand)] text-white text-[8px] font-black rounded-full flex items-center justify-center ring-2 ring-white">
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

          {onOpenSideMenu && (
            <button id="btn-header-side-menu" type="button" onClick={onOpenSideMenu} className={iconBtn} title="Menu" aria-label="Open menu">
              <Menu className="w-[17px] h-[17px]" />
            </button>
          )}

          <button
            id="btn-header-post"
            type="button"
            onClick={onOpenCreate}
            className="glass-button-primary ml-1 hidden lg:inline-flex items-center justify-center gap-1 h-9 px-4 rounded-full active:scale-95 text-white cursor-pointer shrink-0 whitespace-nowrap"
            title="Post a Shop, Home, Barber, or Service"
            aria-label="Post listing"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span className="text-[12.5px] font-bold">Post</span>
          </button>
        </div>
      </div>
    </header>
  );
};

type NavId = 'feed' | 'explore' | 'pricing' | 'liked' | 'profile';

// Compact text navigation: a soft red highlight slides to the active page.
const PillNav: React.FC<{ items: { id: NavId; label: string; icon: React.ReactNode }[]; active: NavId; likedCount: number; onSelect: (id: NavId) => void }> = ({ items, active, likedCount, onSelect }) => {
  const wrap = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector<HTMLButtonElement>(`[data-nav="${active}"]`);
      if (el) setThumb({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [active, likedCount]);
  return (
    <nav ref={wrap} aria-label="Main" className="relative hidden lg:flex items-center gap-0.5 ml-2">
      {thumb && (
        <span
          aria-hidden="true"
          className="dark-tab-thumb absolute top-0 bottom-0 rounded-full bg-brand-500/10 transition-all duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
          style={{ left: thumb.left, width: thumb.width }}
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
          className={`relative z-10 inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[13px] font-semibold transition-colors duration-300 cursor-pointer ${active === n.id ? 'text-brand-600 tab-active' : 'text-slate-500 hover:text-slate-900'}`}
        >
          {n.icon}
          <span>{n.label}</span>
          {n.id === 'liked' && likedCount > 0 && <span className="px-1.5 rounded-full bg-brand-500/10 text-brand-600 text-[10px] font-bold">{likedCount}</span>}
        </button>
      ))}
    </nav>
  );
};
