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
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within/search:text-brand-500 transition-colors pointer-events-none" />
      <input
        id={id}
        type="text"
        placeholder={placeholder}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="w-full pl-10 pr-14 py-2.5 text-sm rounded-full bg-white/80 border border-[var(--hairline)] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-brand-500/30 focus:shadow-[0_0_0_4px_rgba(200,240,126,0.45)] transition-all duration-300"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => setSearchQuery('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full text-[11px] font-bold text-slate-500 hover:text-slate-900 hover:bg-slate-900/5 cursor-pointer"
        >
          Clear
        </button>
      )}
    </div>
  );

  const iconBtn = 'relative w-10 h-10 rounded-full flex items-center justify-center text-slate-700 hover:text-slate-950 hover:bg-white/80 transition-colors cursor-pointer shrink-0';

  return (
    <header ref={headerRef} className="fixed top-0 inset-x-0 z-40 px-2.5 sm:px-5 pt-[max(10px,env(safe-area-inset-top))] pb-2 pointer-events-none pl-safe pr-safe">
      <div id="app-header-shell" className="liquid-glass pointer-events-auto max-w-7xl mx-auto rounded-[26px] px-3 sm:px-4 py-2.5">
        {/* Brand · pill nav · actions */}
        <div className="relative flex items-center justify-between gap-2 sm:gap-4">
          <button type="button" onClick={() => goTab('feed')} className="flex items-center gap-2.5 min-w-0 cursor-pointer group shrink-0" aria-label="AgentsHQ home">
            <img src="/logo.png" alt="AgentsHQ" className="h-9 sm:h-10 w-auto shrink-0 group-hover:scale-105 group-hover:-rotate-3 transition-transform duration-500" />
            <span className="hidden xl:block text-left leading-tight">
              <span className="block font-display text-[15px] text-[var(--ink)]">AgentsHQ</span>
              <span className="block text-[10px] font-semibold text-slate-500">Shops · Homes · Barbers · Services</span>
            </span>
          </button>

          {setActiveTab && (
            <PillNav
              items={[
                ...navItems,
                { id: 'profile' as const, label: 'Profile', icon: currentUser ? <img src={currentUser.avatar} alt="" className="w-4 h-4 rounded-full object-cover" /> : <UserIcon className="w-3.5 h-3.5" /> },
              ]}
              active={activeTab}
              likedCount={likedCount}
              onSelect={goTab}
            />
          )}

          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <div className="relative" ref={currencyDropdownRef}>
              <button
                id="btn-header-currency"
                type="button"
                onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                className="h-10 px-2.5 sm:px-3 rounded-full inline-flex items-center gap-1 text-slate-800 text-xs font-bold hover:bg-white/80 transition-colors cursor-pointer"
                title={`Current Currency: ${activeConfig.name} (${activeConfig.code})`}
                aria-label="Change currency"
              >
                {activeConfig.code === 'HIVE' ? (
                  <span className="w-5 h-5 rounded-md bg-[#1f3d2c] flex items-center justify-center">
                    <HiveMark className="w-3 h-3" />
                  </span>
                ) : (
                  <span className="text-base leading-none">{activeConfig.flag}</span>
                )}
                <span className="font-extrabold text-slate-900 hidden sm:inline">{activeConfig.code}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${isCurrencyOpen ? 'rotate-180' : ''}`} />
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
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 bg-[var(--brand)] text-white text-[9px] font-black rounded-full flex items-center justify-center ring-2 ring-white">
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
                <Menu className="w-[18px] h-[18px]" />
              </button>
            )}

            <button
              id="btn-header-post"
              type="button"
              onClick={onOpenCreate}
              className="glass-button-primary ml-0.5 hidden lg:inline-flex items-center justify-center gap-1 h-10 px-3.5 sm:px-4.5 rounded-full active:scale-95 text-white font-black cursor-pointer shrink-0 whitespace-nowrap"
              title="Post a Shop, Home, Barber, or Service"
              aria-label="Post listing"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="text-[13px] font-black tracking-tight">Post</span>
            </button>
          </div>
        </div>

        {/* Search (categories live in the side menu) */}
        <div className="pt-2.5 flex items-center gap-2">
          {onOpenSideMenu && (
            <button
              id="btn-header-categories"
              type="button"
              onClick={onOpenSideMenu}
              className={`shrink-0 inline-flex items-center gap-1.5 h-[42px] pl-3 pr-3.5 rounded-full text-xs font-black cursor-pointer max-w-[42%] ${
                selectedCategory === 'all' ? 'bg-white/80 border border-[var(--hairline)] text-slate-800 hover:bg-white' : 'btn-ink'
              }`}
              aria-label="Choose a category"
              title="Categories"
            >
              <span className={selectedCategory === 'all' ? 'text-brand-600' : 'text-[var(--accent)]'}>{categoryIcon(selectedCategory, 'w-4 h-4')}</span>
              <span className="truncate">{selectedCategory === 'all' ? 'Categories' : categories.find((c) => c.id === selectedCategory)?.label || 'Category'}</span>
            </button>
          )}
          <div className="flex-1 min-w-0">{searchBox('input-global-search', 'Search homes, shops, barbers…')}</div>
        </div>
      </div>
    </header>
  );
};

type NavId = 'feed' | 'explore' | 'pricing' | 'liked' | 'profile';

// Centered pill navigation (white pill bar, dark-green pill that slides to the active page).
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
    <nav ref={wrap} aria-label="Main" className="hidden lg:flex absolute left-1/2 -translate-x-1/2 items-center gap-0.5 p-1 rounded-full bg-white/90 shadow-[0_0_0_1px_var(--hairline),0_10px_24px_-16px_rgba(16,36,26,0.4)]">
      {thumb && (
        <span
          aria-hidden="true"
          className="dark-tab-thumb absolute top-1 bottom-1 rounded-full bg-[#1f3d2c] shadow-[0_8px_18px_-8px_rgba(11,32,22,0.7)] transition-all duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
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
          className={`relative z-10 inline-flex items-center gap-1.5 px-3.5 lg:px-4 py-1.5 rounded-full text-[12.5px] font-bold transition-colors duration-300 cursor-pointer ${active === n.id ? 'text-white tab-active' : 'text-slate-600 hover:text-slate-950'}`}
        >
          {n.icon}
          <span>{n.label}</span>
          {n.id === 'liked' && likedCount > 0 && <span className="px-1.5 rounded-full bg-[var(--accent)] text-[#10241a] text-[10px] font-black">{likedCount}</span>}
        </button>
      ))}
    </nav>
  );
};
