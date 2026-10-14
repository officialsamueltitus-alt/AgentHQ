import React from 'react';
import { Home, Compass, ShieldCheck, Bookmark, Plus } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile';
  setActiveTab: (tab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile') => void;
  onOpenCreate: () => void;
  likedCount: number;
}

type Tab = 'feed' | 'explore' | 'pricing' | 'liked';
const TABS: { id: Tab; label: string; Icon: typeof Home }[] = [
  { id: 'feed', label: 'Home', Icon: Home },
  { id: 'explore', label: 'Explore', Icon: Compass },
  { id: 'pricing', label: 'Pricing', Icon: ShieldCheck },
  { id: 'liked', label: 'Saved', Icon: Bookmark },
];

// Floating tab bar: inset from the edges, above the home indicator, with a dark-green pill
// that springs to the active tab and a big raised + (post a listing) in the middle.
export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab, onOpenCreate, likedCount }) => {
  const handleTabClick = (tab: Tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };
  const activeIndex = TABS.findIndex((t) => t.id === activeTab);
  // Five slots: two tabs, the + button, two tabs.
  const slot = activeIndex < 2 ? activeIndex : activeIndex + 1;
  const renderTab = ({ id, label, Icon }: (typeof TABS)[number]) => {
    const active = activeTab === id;
    return (
      <button
        key={id}
        id={`nav-tab-${id}`}
        type="button"
        onClick={() => handleTabClick(id)}
        aria-current={active ? 'page' : undefined}
        className={`relative z-10 flex flex-col items-center justify-center gap-0.5 min-h-[50px] rounded-full transition-colors cursor-pointer ${
          active ? 'text-white tab-active' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <span className="relative">
          <Icon className={`w-[21px] h-[21px] transition-transform duration-500 ${active ? 'stroke-[2.4] -translate-y-px scale-110' : 'stroke-[1.9]'} ${id === 'liked' && active ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`} />
          {id === 'liked' && likedCount > 0 && (
            <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[var(--accent)] text-[#10241a] text-[8px] font-black flex items-center justify-center ring-2 ring-white">
              {likedCount}
            </span>
          )}
        </span>
        <span className={`text-[10px] tracking-tight ${active ? 'font-black' : 'font-semibold'}`}>{label}</span>
      </button>
    );
  };

  return (
    <nav
      id="bottom-navigation-bar"
      aria-label="Mobile Navigation"
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pointer-events-none"
    >
      <div className="liquid-glass pointer-events-auto relative mx-auto max-w-md rounded-full p-1.5">
        <div className="relative grid grid-cols-5 items-center">
          {activeIndex >= 0 && (
            <span
              aria-hidden="true"
              className="absolute inset-y-0 rounded-full bg-[#1f3d2c] shadow-[0_8px_18px_-8px_rgba(11,32,22,0.7)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] dark-tab-thumb"
              style={{ width: '20%', transform: `translateX(${slot * 100}%)` }}
            />
          )}
          {TABS.slice(0, 2).map(renderTab)}
          <div className="relative z-20 flex justify-center">
            <button
              id="btn-bottom-post"
              type="button"
              onClick={onOpenCreate}
              aria-label="Post a listing"
              title="Post a listing"
              className="post-fab group relative -mt-9 w-[62px] h-[62px] rounded-full flex items-center justify-center cursor-pointer"
            >
              <span aria-hidden="true" className="post-fab-ring absolute inset-0 rounded-full" />
              <Plus className="relative w-8 h-8 stroke-[2.75] transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-hover:rotate-90 group-active:rotate-90" />
            </button>
          </div>
          {TABS.slice(2).map(renderTab)}
        </div>
      </div>
    </nav>
  );
};
