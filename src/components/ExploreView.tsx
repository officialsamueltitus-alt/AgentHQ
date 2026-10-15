import React, { useState } from 'react';
import { canonicalCategory } from '../data/categories';
import { 
  Store, 
  Home, 
  Scissors, 
  Wrench, 
  Cpu, 
  Sparkles, 
  CheckCircle, 
  MessageCircle, 
  ArrowRight,
  Shield,
  Star,
  UtensilsCrossed,
  Search,
  X, Building2 } from 'lucide-react';
import { Category, ListingPost, PosterProfile } from '../types';

interface ExploreViewProps {
  onSelectCategory: (category: Category) => void;
  posts: ListingPost[];
  onOpenContact: (poster: PosterProfile) => void;
  onOpenPost: (post: ListingPost) => void;
  onOpenProfile: (poster: PosterProfile) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  onSelectCategory,
  posts,
  onOpenContact,
  onOpenPost,
  onOpenProfile,
}) => {
  const [categorySearch, setCategorySearch] = useState('');
  const [agentSearch, setAgentSearch] = useState('');

  const categoryHighlights = [
    {
      id: 'foodies' as Category,
      title: 'Shopping & Foodies',
      count: posts.filter((p) => p.category === 'foodies').length,
      desc: 'Food stuffs, pantry groceries, eatables, artisanal snacks & consumable goods',
      gradient: 'from-emerald-600 to-amber-600',
      icon: <UtensilsCrossed className="w-6 h-6 text-white" />,
      bgImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&auto=format&fit=crop&q=80',
    },
    {
      id: 'shops' as Category,
      title: 'Let Shops & Commercial',
      count: posts.filter((p) => p.category === 'shops').length,
      desc: 'Prime retail units, boutique corners, café spaces & commercial premises',
      gradient: 'from-amber-500 to-brand-600',
      icon: <Store className="w-6 h-6 text-white" />,
      bgImage: 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?w=600&auto=format&fit=crop&q=80',
    },
    {
      id: 'property' as Category,
      title: 'Rent Apartments & Homes',
      count: posts.filter((p) => p.category === 'property').length,
      desc: 'Modern lofts, luxury penthouses, family homes & studio flats',
      gradient: 'from-brand-600 to-brand-800',
      icon: <Home className="w-6 h-6 text-white" />,
      bgImage: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600&auto=format&fit=crop&q=80',
    },
    {
      id: 'realestate' as Category,
      title: 'Real Estate',
      count: posts.filter((p) => canonicalCategory(p.category) === 'realestate').length,
      desc: 'Houses, duplexes, land & plots for sale, estates and investment properties',
      gradient: 'from-violet-600 to-slate-900',
      icon: <Building2 className="w-6 h-6 text-white" />,
      bgImage: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=600&auto=format&fit=crop&q=80',
    },
    {
      id: 'barbers' as Category,
      title: 'Barbers & Grooming',
      count: posts.filter((p) => p.category === 'barbers').length,
      desc: 'Master taper fades, hot towel shaves, beard sculpting & VIP house calls',
      gradient: 'from-rose-600 to-indigo-900',
      icon: <Scissors className="w-6 h-6 text-white" />,
      bgImage: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&auto=format&fit=crop&q=80',
    },
    {
      id: 'services' as Category,
      title: 'Skilled Services & Trades',
      count: posts.filter((p) => p.category === 'services').length,
      desc: 'Certified electricians, auto mechanics, bespoke tailors & repair specialists',
      gradient: 'from-slate-800 to-brand-600',
      icon: <Wrench className="w-6 h-6 text-white" />,
      bgImage: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80',
    },
    {
      id: 'solutions' as Category,
      title: 'Solutions & Equipment',
      count: posts.filter((p) => p.category === 'solutions').length,
      desc: 'Contracting machinery, scaffolding, camera rigs & business tools',
      gradient: 'from-blue-600 to-slate-900',
      icon: <Cpu className="w-6 h-6 text-white" />,
      bgImage: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=600&auto=format&fit=crop&q=80',
    },
  ];

  // Distinct verified posters across posts
  // Everyone who has posted, Verified accounts first (only they show the ✔ tick).
  const verifiedPosters: PosterProfile[] = Array.from(
    new Map<string, PosterProfile>(posts.map((p) => [p.poster.id, p.poster])).values()
  ).sort((a, b) => Number(b.verified) - Number(a.verified));

  // Filter categories with max 5 rule unless searched
  const isCategorySearching = categorySearch.trim().length > 0;
  const filteredCategories = categoryHighlights.filter((cat) => {
    if (!isCategorySearching) return true;
    const q = categorySearch.toLowerCase().trim();
    return (
      cat.title.toLowerCase().includes(q) ||
      cat.desc.toLowerCase().includes(q) ||
      cat.id.toLowerCase().includes(q)
    );
  });
  const displayedCategories = isCategorySearching ? filteredCategories : filteredCategories.slice(0, 5);

  // Filter agents with max 5 rule unless searched
  const isAgentSearching = agentSearch.trim().length > 0;
  const filteredAgents = verifiedPosters.filter((poster) => {
    if (!isAgentSearching) return true;
    const q = agentSearch.toLowerCase().trim();
    return (
      poster.name.toLowerCase().includes(q) ||
      poster.headline.toLowerCase().includes(q) ||
      poster.location.toLowerCase().includes(q) ||
      (poster.handle?.toLowerCase().includes(q) ?? false)
    );
  });
  const displayedAgents = isAgentSearching ? filteredAgents : filteredAgents.slice(0, 5);

  return (
    <div id="explore-view-container" className="page-in space-y-8 w-full max-w-7xl mx-auto pb-16">
      {/* Category Grid */}
      <div>
        <div className="mb-5 px-1 space-y-3">
          {/* Straight-line container fit header */}
          <div data-reveal="left" className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-200/70">
            <div className="flex items-center space-x-3 flex-wrap">
              <h2 className="font-display text-[22px] sm:text-[30px] text-[var(--ink)]">
                Explore Categories
              </h2>
              <span className="inline-flex items-center text-xs font-bold text-slate-700 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-2xs whitespace-nowrap">
                7 Core Market Hubs
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 truncate max-w-lg">
              Browse dedicated marketplaces for food & shopping, shops, homes, grooming, and trade services
            </p>
          </div>

          {/* Category Search Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                id="input-search-categories"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Search categories (e.g. food, shops, rent, barber)..."
                className="w-full pl-9.5 pr-8 py-2 text-xs rounded-xl bg-white border border-slate-200 focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 shadow-2xs text-slate-800 placeholder:text-slate-400 transition-all"
              />
              {categorySearch && (
                <button
                  type="button"
                  id="btn-clear-category-search"
                  onClick={() => setCategorySearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
              {isCategorySearching ? (
                <span>Found {filteredCategories.length} {filteredCategories.length === 1 ? 'hub' : 'hubs'}</span>
              ) : (
                <span>Showing 5 of {categoryHighlights.length} hubs (search to view all)</span>
              )}
            </div>
          </div>
        </div>

        {displayedCategories.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs">
            <p className="text-sm font-bold text-slate-700">No categories found matching &ldquo;{categorySearch}&rdquo;</p>
            <button
              type="button"
              onClick={() => setCategorySearch('')}
              className="mt-3 px-4 py-1.5 rounded-xl bg-brand-50 text-brand-600 text-xs font-bold hover:bg-brand-100 transition-colors cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedCategories.map((cat) => (
              <div
                key={cat.id}
                data-reveal
                id={`explore-cat-card-${cat.id}`}
                onClick={() => onSelectCategory(cat.id)}
                className="group relative rounded-3xl overflow-hidden shadow-xs hover:shadow-[0_30px_60px_-30px_rgba(15,23,42,0.7)] hover:-translate-y-1.5 transition-[box-shadow,translate] duration-500 border border-slate-100 cursor-pointer h-48 sm:h-52 flex flex-col justify-end p-5 sm:p-6"
              >
                <img
                  src={cat.bgImage}
                  alt={cat.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#7a0f26]/95 via-[#0b0f19]/50 to-transparent" />

                <div className="relative z-10 text-white">
                  <div className="flex items-center justify-between mb-2">
                    <div className="p-2.5 rounded-xl bg-brand-600/90 backdrop-blur-md shadow-xs">
                      {cat.icon}
                    </div>
                    <span className="text-xs font-bold bg-white/25 backdrop-blur-md px-3 py-1 rounded-full">
                      {cat.count} Available
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-white group-hover:text-brand-300 transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-slate-200 line-clamp-2 mt-1">
                    {cat.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Featured Verified Agents & Artisans */}
      <div data-reveal className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2.5">
              <h2 className="font-display text-[22px] sm:text-[30px] text-[var(--ink)]">
                Agents & Professional Masters
              </h2>
              <div className="p-1.5 rounded-xl bg-brand-50 text-brand-600 shrink-0">
                <Shield className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Connect directly by phone, WhatsApp and socials — Verified accounts are listed first
            </p>
          </div>

          {/* Search Bar for Agents */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72 md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                id="input-search-agents"
                value={agentSearch}
                onChange={(e) => setAgentSearch(e.target.value)}
                placeholder="Search agents & masters..."
                className="w-full pl-9.5 pr-8 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 text-slate-800 placeholder:text-slate-400 transition-all shadow-2xs"
              />
              {agentSearch && (
                <button
                  type="button"
                  id="btn-clear-agent-search"
                  onClick={() => setAgentSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0 hidden sm:block">
              {isAgentSearching ? (
                <span>Found {filteredAgents.length} {filteredAgents.length === 1 ? 'person' : 'persons'}</span>
              ) : (
                <span>Showing 5 of {verifiedPosters.length} persons</span>
              )}
            </div>
          </div>
        </div>

        {displayedAgents.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200/80">
            <p className="text-sm font-bold text-slate-700">No verified agents found matching &ldquo;{agentSearch}&rdquo;</p>
            <p className="text-xs text-slate-500 mt-1">Try searching another name, specialty, or location.</p>
            <button
              type="button"
              onClick={() => setAgentSearch('')}
              className="mt-3 px-4 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 transition-colors cursor-pointer shadow-xs"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayedAgents.map((poster) => (
              <div
                key={poster.id}
                className="p-4 rounded-2xl bg-slate-50/80 hover:bg-white border border-slate-200/70 hover:border-brand-200 hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
              >
                <div 
                  className="flex items-start space-x-3 cursor-pointer"
                  onClick={() => onOpenProfile(poster)}
                  title={`View ${poster.name}'s Profile`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={poster.avatar}
                      alt={poster.name}
                      className="w-13 h-13 rounded-2xl object-cover ring-2 ring-white shadow-xs group-hover:ring-brand-500 transition-all"
                    />
                    {poster.verified && (
                      <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-xs">
                        <CheckCircle className="w-4 h-4 text-brand-600 fill-brand-600 text-white" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-extrabold text-slate-900 truncate group-hover:text-brand-600 transition-colors">
                      {poster.name}
                    </h4>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{poster.headline}</p>
                    <div className="flex items-center space-x-2 text-xs text-slate-400 mt-1.5">
                      <span className="text-amber-500 font-black flex items-center">
                        <Star className="w-3.5 h-3.5 fill-amber-400 mr-0.5 inline" />
                        {poster.rating.toFixed(1)}
                      </span>
                      <span>({poster.reviewCount})</span>
                      <span>•</span>
                      <span className="truncate">{poster.location}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 mt-4 pt-3 border-t border-slate-200/60">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(poster)}
                    className="flex-1 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-brand-600 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer text-center"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenContact(poster)}
                    className="inline-flex items-center justify-center space-x-1 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shrink-0 cursor-pointer shadow-xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Contact</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
