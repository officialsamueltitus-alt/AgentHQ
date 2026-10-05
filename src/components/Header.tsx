import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { 
  
  Search, 
  Plus, 
  Sparkles, 
  Scissors, 
  Store, 
  Home as HomeIcon, 
  Wrench, 
  Cpu, 
  Tag,
  Compass,
  Bookmark,
  User as UserIcon,
  Bell,
  Menu,
  UtensilsCrossed,
  ChevronDown,
  Globe,
  ShieldCheck
} from 'lucide-react';
import { Category, CategoryItem, PosterProfile, AppNotification } from '../types';
import { NotificationCenter } from './NotificationCenter';
import { useCurrency } from '../utils/currency';
import { CurrencyPicker } from './CurrencyPicker';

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

  const getCategoryIcon = (catId: string) => {
    switch (catId) {
      case 'all':
        return <Sparkles className="w-3.5 h-3.5" />;
      case 'foodies':
        return <UtensilsCrossed className="w-3.5 h-3.5" />;
      case 'shops':
        return <Store className="w-3.5 h-3.5" />;
      case 'property':
        return <HomeIcon className="w-3.5 h-3.5" />;
      case 'barbers':
        return <Scissors className="w-3.5 h-3.5" />;
      case 'services':
        return <Wrench className="w-3.5 h-3.5" />;
      case 'solutions':
        return <Cpu className="w-3.5 h-3.5" />;
      default:
        return <Tag className="w-3.5 h-3.5" />;
    }
  };

  const goTab = (tab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile') => {
    if (!setActiveTab) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const navItems = [
    { id: 'feed' as const, label: 'Feed', icon: <HomeIcon className="w-3.5 h-3.5" /> },
    { id: 'explore' as const, label: 'Explore', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'pricing' as const, label: 'Pricing', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'liked' as const, label: 'Saved', icon: <Bookmark className="w-3.5 h-3.5" /> },
  ];

  const searchBox = (id: string, placeholder: string) => (
    <div className="relative group/search">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within/search:text-red-500 transition-colors pointer-events-none" />
      <input
        id={id}
        type="text"
        placeholder={placeholder}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="w-full pl-10 pr-14 py-2.5 text-sm rounded-full bg-slate-900/[0.05] border border-transparent text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-red-500/30 focus:shadow-[0_0_0_4px_rgba(225,29,46,0.10)] transition-all"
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
      <div className="liquid-glass pointer-events-auto max-w-7xl mx-auto rounded-[26px] px-3 sm:px-4 py-2.5">
        {/* Brand · search · nav · actions */}
        <div className="relative flex items-center justify-between gap-2 sm:gap-4">
          <button type="button" onClick={() => goTab('feed')} className="flex items-center gap-2.5 min-w-0 cursor-pointer group shrink-0" aria-label="AgentsHQ home">
            <img src="/logo.png" alt="AgentsHQ" className="h-9 sm:h-10 w-auto shrink-0 group-hover:scale-105 transition-transform duration-300" />
            <span className="hidden 2xl:block text-left leading-tight">
              <span className="block text-[13px] font-black tracking-tight text-slate-950">AgentsHQ</span>
              <span className="block text-[10px] font-semibold text-slate-500">Shops · Homes · Barbers · Services</span>
            </span>
          </button>

          <div className="hidden sm:block flex-1 min-w-[180px] max-w-lg">{searchBox('input-global-search', 'Search homes, shops, barbers, services…')}</div>

          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            {setActiveTab && (
              <nav className="hidden md:flex segmented mr-1" aria-label="Main">
                {navItems.map((n) => (
                  <button
                    key={n.id}
                    id={`desktop-nav-${n.id}`}
                    type="button"
                    aria-pressed={activeTab === n.id}
                    onClick={() => goTab(n.id)}
                    className="inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {n.icon}
                    <span>{n.label}</span>
                    {n.id === 'liked' && likedCount > 0 && <span className="px-1.5 rounded-full bg-amber-500 text-white text-[10px] font-black">{likedCount}</span>}
                  </button>
                ))}
                <button id="desktop-nav-profile" type="button" aria-pressed={activeTab === 'profile'} onClick={() => goTab('profile')} className="inline-flex items-center gap-1.5 cursor-pointer">
                  {currentUser ? <img src={currentUser.avatar} alt="" className="w-4 h-4 rounded-full object-cover" /> : <UserIcon className="w-3.5 h-3.5" />}
                  <span>Profile</span>
                </button>
              </nav>
            )}

            <div className="relative" ref={currencyDropdownRef}>
              <button
                id="btn-header-currency"
                type="button"
                onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                className="h-10 px-2.5 sm:px-3 rounded-full inline-flex items-center gap-1 text-slate-800 text-xs font-bold hover:bg-white/80 transition-colors cursor-pointer"
                title={`Current Currency: ${activeConfig.name} (${activeConfig.code})`}
                aria-label="Change currency"
              >
                <span className="text-base leading-none">{activeConfig.flag}</span>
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
              className="glass-button-primary ml-0.5 inline-flex items-center justify-center gap-1 h-10 px-3.5 sm:px-4.5 rounded-full active:scale-95 text-white font-black cursor-pointer shrink-0 whitespace-nowrap"
              title="Post a Shop, Home, Barber, or Service"
              aria-label="Post listing"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="text-[13px] font-black tracking-tight">Post</span>
            </button>
          </div>
        </div>

        {/* Mobile search */}
        <div className="mt-2.5 sm:hidden">{searchBox('input-mobile-search', 'Search homes, shops, barbers…')}</div>

        {/* Categories */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 -mx-1 px-1 no-scrollbar text-xs">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                id={`cat-filter-${cat.id}`}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                  isSelected ? 'btn-ink' : 'bg-white/70 border border-[var(--hairline)] text-slate-700 hover:bg-white hover:text-slate-950'
                }`}
              >
                <span className={isSelected ? 'text-red-300' : 'text-slate-500'}>{getCategoryIcon(cat.id)}</span>
                <span>{cat.label}</span>
                {cat.isCustom && <span className={`text-[9px] px-1 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-red-100 text-red-700'}`}>Custom</span>}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
