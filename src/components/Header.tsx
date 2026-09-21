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
import { useCurrency, CURRENCIES, CurrencyCode } from '../utils/currency';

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
  const { currency, setCurrency, activeConfig } = useCurrency();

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

  // Close currency dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(e.target as Node)) {
        setIsCurrencyOpen(false);
      }
    };
    if (isCurrencyOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isCurrencyOpen]);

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

  return (
    <header
      ref={headerRef}
      className="fixed top-0 inset-x-0 z-40 glass-panel !border-t-0 !border-l-0 !border-r-0 !border-b !border-white/60 shadow-xs w-full"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        {/* Top Brand & Navigation Line */}
        <div className="flex items-center justify-between gap-2 sm:gap-6">
          {/* Logo & Brand Name */}
          <div 
            onClick={() => {
              if (setActiveTab) setActiveTab('feed');
              window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
              document.documentElement.scrollTop = 0;
              document.body.scrollTop = 0;
            }}
            className="flex items-center space-x-2 sm:space-x-2.5 min-w-0 cursor-pointer group shrink-0"
          >
            <img
              src="/logo.png"
              alt="AgentsHQ"
              className="h-9 sm:h-12 w-auto shrink-0 group-hover:scale-105 transition-transform"
            />
            <div className="min-w-0 hidden md:block">
              <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                Shops • Homes • Barbers • Services
              </p>
            </div>
          </div>

          {/* Desktop & Tablet Centered Search Bar */}
          <div className="hidden sm:block flex-1 max-w-xl mx-2 lg:mx-6">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4 text-red-500" />
              </div>
              <input
                id="input-global-search"
                type="text"
                placeholder="Search shops to let, apartments, barbers, services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2 sm:py-2.5 text-xs sm:text-sm glass-input rounded-2xl text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Right Desktop Nav Links & Post CTA */}
          <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
            {/* Desktop Navigation Tabs (Hidden on mobile) */}
            {setActiveTab && (
              <nav className="hidden md:flex items-center space-x-1 glass-panel-subtle p-1 rounded-2xl">
                <button
                  type="button"
                  id="desktop-nav-feed"
                  onClick={() => {
                    setActiveTab('feed');
                    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                    document.documentElement.scrollTop = 0;
                    document.body.scrollTop = 0;
                  }}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'feed'
                      ? 'glass-button text-red-600 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-red-600 hover:bg-white/40'
                  }`}
                >
                  <HomeIcon className="w-3.5 h-3.5" />
                  <span>Feed</span>
                </button>

                <button
                  type="button"
                  id="desktop-nav-explore"
                  onClick={() => {
                    setActiveTab('explore');
                    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                    document.documentElement.scrollTop = 0;
                    document.body.scrollTop = 0;
                  }}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'explore'
                      ? 'glass-button text-red-600 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-red-600 hover:bg-white/40'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Explore</span>
                </button>

                <button
                  type="button"
                  id="desktop-nav-pricing"
                  onClick={() => {
                    setActiveTab('pricing');
                    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                    document.documentElement.scrollTop = 0;
                    document.body.scrollTop = 0;
                  }}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'pricing'
                      ? 'glass-button text-red-600 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-red-600 hover:bg-white/40'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Pricing</span>
                </button>

                <button
                  type="button"
                  id="desktop-nav-liked"
                  onClick={() => {
                    setActiveTab('liked');
                    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                    document.documentElement.scrollTop = 0;
                    document.body.scrollTop = 0;
                  }}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all relative cursor-pointer ${
                    activeTab === 'liked'
                      ? 'glass-button text-amber-600 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-amber-600 hover:bg-white/40'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${activeTab === 'liked' ? 'fill-amber-500' : ''}`} />
                  <span>Saved</span>
                  {likedCount > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-black">
                      {likedCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  id="desktop-nav-profile"
                  onClick={() => {
                    setActiveTab('profile');
                    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                    document.documentElement.scrollTop = 0;
                    document.body.scrollTop = 0;
                  }}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'profile'
                      ? 'glass-button text-red-600 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-red-600 hover:bg-white/40'
                  }`}
                >
                  {currentUser ? (
                    <img 
                      src={currentUser.avatar} 
                      alt={currentUser.name} 
                      className="w-4 h-4 rounded-full object-cover ring-1 ring-red-400" 
                    />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5" />
                  )}
                  <span>Profile</span>
                </button>
              </nav>
            )}

            {/* Multi-Currency Selector Dropdown in Glass Form */}
            <div className="relative" ref={currencyDropdownRef}>
              <button
                id="btn-header-currency"
                type="button"
                onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                className="glass-button inline-flex items-center space-x-1 sm:space-x-1.5 px-2.5 py-2 sm:px-3 sm:py-2 rounded-xl text-slate-800 text-xs font-bold transition-all cursor-pointer shrink-0"
                title={`Current Currency: ${activeConfig.name} (${activeConfig.code})`}
                aria-label="Change currency"
              >
                <span className="text-sm">{activeConfig.flag}</span>
                <span className="font-extrabold text-slate-900 hidden sm:inline">{activeConfig.code}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${isCurrencyOpen ? 'rotate-180' : ''}`} />
              </button>

              {isCurrencyOpen && (
                <div 
                  id="currency-dropdown-menu"
                  className="absolute right-0 mt-1.5 w-56 sm:w-60 glass-panel rounded-2xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="px-3 py-1.5 border-b border-white/60 flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-red-600">Select Currency</span>
                    <span className="text-[10px] text-slate-500">Live Rates</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto p-1 space-y-0.5">
                    {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => {
                      const item = CURRENCIES[code];
                      const isSelected = currency === code;
                      return (
                        <button
                          key={code}
                          id={`currency-option-${code.toLowerCase()}`}
                          type="button"
                          onClick={() => {
                            setCurrency(code);
                            setIsCurrencyOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors text-left cursor-pointer ${
                            isSelected 
                              ? 'bg-red-500/15 text-red-700 font-black border border-red-500/20' 
                              : 'hover:bg-white/60 text-slate-700 font-semibold'
                          }`}
                        >
                          <div className="flex items-center space-x-2 min-w-0">
                            <span className="text-base">{item.flag}</span>
                            <div className="truncate">
                              <span className="font-extrabold">{item.code}</span>
                              <span className="text-slate-500 text-[11px] ml-1 truncate">({item.name})</span>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-black shrink-0 ml-1">
                            {item.symbol.trim()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Real-time Affiliate & Tier Notification Trigger in Glass Form */}
            <button
              id="btn-header-notifications"
              type="button"
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="glass-button relative p-2 sm:p-2.5 rounded-xl text-slate-700 hover:text-red-600 transition-all cursor-pointer shrink-0"
              title="Alerts & Affiliate Notifications"
              aria-label="View notifications"
            >
              <Bell className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-xs animate-pulse">
                  {unreadCount}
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
              <button
                id="btn-header-side-menu"
                type="button"
                onClick={onOpenSideMenu}
                className="glass-button p-2 sm:p-2.5 rounded-xl text-slate-700 hover:text-red-600 transition-all cursor-pointer shrink-0"
                title="Menu"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </button>
            )}

            {/* POST CTA in Glass Button Primary Style */}
            <button
              id="btn-header-post"
              type="button"
              onClick={onOpenCreate}
              className="glass-button-primary inline-flex items-center justify-center space-x-1 sm:space-x-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl active:scale-95 text-white font-black shadow-md hover:shadow-red-500/35 transition-all cursor-pointer shrink-0 min-h-[36px] sm:min-h-[40px] whitespace-nowrap"
              title="Post a Shop, Home, Barber, or Service"
              aria-label="Post listing"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
              <span className="text-xs sm:text-sm font-black tracking-wider uppercase">POST</span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar (Visible only on small screens) in Glass Form */}
        <div className="relative mt-2.5 sm:hidden">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4 text-red-500" />
          </div>
          <input
            id="input-mobile-search"
            type="text"
            placeholder="Search shops, apartments, barbers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2 text-xs glass-input rounded-2xl text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Filter Pills in Glass Form */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-3 pb-1 no-scrollbar text-xs">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                id={`cat-filter-${cat.id}`}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'glass-button-primary shadow-xs scale-102 font-extrabold'
                    : 'glass-button text-slate-700 hover:text-red-600'
                }`}
              >
                <span>{getCategoryIcon(cat.id)}</span>
                <span>{cat.label}</span>
                {cat.isCustom && (
                  <span className={`text-[9px] px-1 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-red-100 text-red-700'}`}>
                    Custom
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
