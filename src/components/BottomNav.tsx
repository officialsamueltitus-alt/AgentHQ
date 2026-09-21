import React from 'react';
import { 
  Home, 
  Compass, 
  ShieldCheck, 
  Heart, 
  Bookmark, 
  User, 
  Plus
} from 'lucide-react';
import { PosterProfile } from '../types';

interface BottomNavProps {
  activeTab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile';
  setActiveTab: (tab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile') => void;
  onOpenCreate: () => void;
  likedCount: number;
  currentUser: PosterProfile;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenCreate,
  likedCount,
  currentUser,
}) => {
  const handleTabClick = (tab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile') => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  return (
    <nav 
      id="bottom-navigation-bar"
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-panel !border-b-0 !border-l-0 !border-r-0 !border-t !border-white/60 shadow-lg pb-safe"
    >
      <div className="w-full max-w-md sm:max-w-lg mx-auto px-2 py-1.5 flex items-center justify-between">
        {/* Feed Tab */}
        <button
          id="nav-tab-feed"
          type="button"
          onClick={() => handleTabClick('feed')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 min-h-[44px] rounded-xl transition-all cursor-pointer ${
            activeTab === 'feed' ? 'text-red-600 font-bold scale-105 glass-pill shadow-2xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Home className={`w-5 h-5 ${activeTab === 'feed' ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span className="text-[10px] mt-0.5 font-semibold">Feed</span>
        </button>

        {/* Explore / Categories */}
        <button
          id="nav-tab-explore"
          type="button"
          onClick={() => handleTabClick('explore')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 min-h-[44px] rounded-xl transition-all cursor-pointer ${
            activeTab === 'explore' ? 'text-red-600 font-bold scale-105 glass-pill shadow-2xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Compass className={`w-5 h-5 ${activeTab === 'explore' ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span className="text-[10px] mt-0.5 font-semibold">Explore</span>
        </button>

        {/* Pricing Tab */}
        <button
          id="nav-tab-pricing"
          type="button"
          onClick={() => handleTabClick('pricing')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 min-h-[44px] rounded-xl transition-all cursor-pointer ${
            activeTab === 'pricing' ? 'text-red-600 font-bold scale-105 glass-pill shadow-2xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className={`w-5 h-5 ${activeTab === 'pricing' ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span className="text-[10px] mt-0.5 font-semibold">Pricing</span>
        </button>

        {/* Saved / Bookmarks */}
        <button
          id="nav-tab-liked"
          type="button"
          onClick={() => handleTabClick('liked')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 min-h-[44px] relative rounded-xl transition-all cursor-pointer ${
            activeTab === 'liked' ? 'text-amber-600 font-bold scale-105 glass-pill shadow-2xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            <Bookmark className={`w-5 h-5 ${activeTab === 'liked' ? 'fill-amber-500 stroke-[2.5]' : 'stroke-2'}`} />
            {likedCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-amber-500 text-white text-[8px] font-black flex items-center justify-center shadow-2xs">
                {likedCount}
              </span>
            )}
          </div>
          <span className="text-[10px] mt-0.5 font-semibold">Saved</span>
        </button>

        {/* Profile */}
        <button
          id="nav-tab-profile"
          type="button"
          onClick={() => handleTabClick('profile')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 min-h-[44px] rounded-xl transition-all cursor-pointer ${
            activeTab === 'profile' ? 'text-red-600 font-bold scale-105 glass-pill shadow-2xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            <img
              src={currentUser.avatar}
              alt="Profile"
              className={`w-5 h-5 rounded-full object-cover ring-2 ${
                activeTab === 'profile' ? 'ring-red-600' : 'ring-slate-300'
              }`}
            />
          </div>
          <span className="text-[10px] mt-0.5 font-semibold">Profile</span>
        </button>
      </div>
    </nav>
  );
};

