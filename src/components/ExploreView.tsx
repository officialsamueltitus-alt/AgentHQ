import React, { useMemo, useState } from 'react';
import { canonicalCategory } from '../data/categories';
import { Store, Home, Scissors, Wrench, Cpu, CheckCircle, MessageCircle, ArrowUpRight, Star, UtensilsCrossed, Search, X, Building2, MapPin } from 'lucide-react';
import { Category, ListingPost, PosterProfile } from '../types';
import { useCurrency } from '../utils/currency';

interface ExploreViewProps {
  onSelectCategory: (category: Category) => void;
  posts: ListingPost[];
  onOpenContact: (poster: PosterProfile) => void;
  onOpenPost: (post: ListingPost) => void;
  onOpenProfile: (poster: PosterProfile) => void;
}

// The market hubs. The cover is the newest real listing photo in the hub when there is one,
// otherwise a plain photo of that kind of place.
const HUBS: { id: Category; title: string; desc: string; Icon: typeof Store; cover: string }[] = [
  { id: 'property', title: 'Homes & apartments', desc: 'Modern lofts, family homes and studio flats to rent', Icon: Home, cover: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop&q=80' },
  { id: 'realestate', title: 'Real Estate', desc: 'Houses, duplexes, land and plots for sale', Icon: Building2, cover: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=900&auto=format&fit=crop&q=80' },
  { id: 'shops', title: 'Shops & commercial', desc: 'Retail units, boutique corners and café spaces', Icon: Store, cover: 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?w=900&auto=format&fit=crop&q=80' },
  { id: 'foodies', title: 'Shopping & foodies', desc: 'Groceries, snacks and everyday goods', Icon: UtensilsCrossed, cover: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&auto=format&fit=crop&q=80' },
  { id: 'barbers', title: 'Barbers & grooming', desc: 'Fades, shaves, beard work and house calls', Icon: Scissors, cover: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=900&auto=format&fit=crop&q=80' },
  { id: 'services', title: 'Skilled services', desc: 'Electricians, mechanics, tailors and repairs', Icon: Wrench, cover: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=900&auto=format&fit=crop&q=80' },
  { id: 'solutions', title: 'Solutions & equipment', desc: 'Machinery, scaffolding, camera rigs and tools', Icon: Cpu, cover: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=900&auto=format&fit=crop&q=80' },
];

export const ExploreView: React.FC<ExploreViewProps> = ({ onSelectCategory, posts, onOpenContact, onOpenPost, onOpenProfile }) => {
  const [categorySearch, setCategorySearch] = useState('');
  const [agentSearch, setAgentSearch] = useState('');
  const { describePrice } = useCurrency();

  // Listings per hub, newest first.
  const byHub = useMemo(() => {
    const map: Record<string, ListingPost[]> = {};
    for (const p of posts) (map[canonicalCategory(p.category)] ||= []).push(p);
    for (const k of Object.keys(map)) map[k].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    return map;
  }, [posts]);

  const hubs = HUBS.map((h) => {
    const list = byHub[h.id] || [];
    return { ...h, count: list.length, cover: list.find((p) => p.images?.[0])?.images[0] || h.cover };
  });

  const q = categorySearch.toLowerCase().trim();
  const shownHubs = q ? hubs.filter((h) => `${h.title} ${h.desc} ${h.id}`.toLowerCase().includes(q)) : hubs;

  // Rows of the newest listings, for the busiest hubs.
  const rows = hubs
    .filter((h) => h.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map((h) => ({ hub: h, items: (byHub[h.id] || []).slice(0, 10) }));

  // Everyone who has posted, Verified accounts first (only they show the tick).
  const people: PosterProfile[] = Array.from(new Map<string, PosterProfile>(posts.map((p) => [p.poster.id, p.poster])).values()).sort(
    (a, b) => Number(b.verified) - Number(a.verified)
  );
  const aq = agentSearch.toLowerCase().trim();
  const foundPeople = aq
    ? people.filter((p) => `${p.name} ${p.headline} ${p.location} ${p.handle || ''}`.toLowerCase().includes(aq))
    : people;
  const shownPeople = aq ? foundPeople : foundPeople.slice(0, 8);

  return (
    <div id="explore-view-container" className="page-in w-full max-w-7xl mx-auto pb-16 space-y-12 sm:space-y-16">
      {/* Heading + search */}
      <header className="text-center pt-2 sm:pt-6">
        <p className="rise-in inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-white ring-1 ring-[var(--hairline)] text-[12px] font-semibold text-slate-600">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
          {hubs.length} market hubs · {posts.length} live {posts.length === 1 ? 'listing' : 'listings'}
        </p>
        <h1 className="font-display mt-4 text-[34px] min-[400px]:text-[40px] sm:text-[60px] text-[var(--ink)]">
          <span className="block overflow-hidden pb-[0.06em]">
            <span className="word-up" style={{ '--d': '0ms' } as React.CSSProperties}>
              Explore the market.
            </span>
          </span>
        </h1>
        <p className="rise-in [animation-delay:200ms] mt-3 text-[14px] sm:text-[15px] text-slate-500 max-w-md mx-auto">
          Homes, land, shops, food, grooming and trades, each in its own hub.
        </p>
        <div className="rise-in [animation-delay:300ms] relative mt-6 max-w-md mx-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            id="input-search-categories"
            value={categorySearch}
            onChange={(e) => setCategorySearch(e.target.value)}
            placeholder="Search hubs: food, shops, rent, land, barber…"
            className="w-full h-12 pl-11 pr-11 text-[14px] rounded-full bg-white ring-1 ring-slate-900/[0.07] shadow-[0_10px_30px_-20px_rgba(15,23,42,0.5)] focus:outline-none focus:ring-brand-500/30 focus:shadow-[0_0_0_4px_rgba(255,77,94,0.12)] text-slate-800 placeholder:text-slate-400 transition-all"
          />
          {categorySearch && (
            <button
              type="button"
              id="btn-clear-category-search"
              onClick={() => setCategorySearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Hub gallery: the first hub is a big feature tile on larger screens */}
      {shownHubs.length === 0 ? (
        <div className="p-8 text-center rounded-[28px] bg-white ring-1 ring-[var(--hairline)]">
          <p className="text-sm font-semibold text-slate-700">No hubs match &ldquo;{categorySearch}&rdquo;</p>
          <button type="button" onClick={() => setCategorySearch('')} className="mt-3 h-9 px-4 rounded-full bg-brand-500/10 text-brand-700 text-xs font-semibold cursor-pointer">
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-[170px] sm:auto-rows-[210px] gap-3 sm:gap-4">
          {shownHubs.map((h, i) => {
            const big = i === 0 && !q;
            // With all seven hubs on a 4-column grid, the last two stretch to close the row.
            const wide = !q && shownHubs.length === 7 && i >= 5;
            return (
              <button
                key={h.id}
                type="button"
                data-reveal
                style={{ '--reveal-delay': `${(i % 4) * 70}ms` } as React.CSSProperties}
                id={`explore-cat-card-${h.id}`}
                onClick={() => onSelectCategory(h.id)}
                className={`hub-tile group relative rounded-[28px] overflow-hidden text-left cursor-pointer bg-gradient-to-br ${i % 2 ? 'from-slate-600 to-slate-950' : 'from-rose-500 to-red-800'} ${big ? 'col-span-2 row-span-2' : ''} ${wide ? 'lg:col-span-2' : ''}`}
              >
                <img src={h.cover} alt="" loading="lazy" decoding="async" onError={(e) => (e.currentTarget.style.display = 'none')} className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.08]" />
                <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.05)_0%,rgba(0,0,0,0.1)_45%,rgba(11,15,25,0.78)_100%)]" />
                <span className="card-chip absolute top-3 left-3 h-7 px-2.5 inline-flex items-center rounded-full text-[11px] font-semibold">
                  {h.count} Available
                </span>
                <span className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white text-slate-900 flex items-center justify-center opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 [@media(hover:none)]:hidden">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
                <span className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5 text-white">
                  <span className={`flex items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md mb-2.5 transition-transform duration-500 group-hover:-rotate-6 ${big ? 'w-12 h-12' : 'w-9 h-9'}`}>
                    <h.Icon className={big ? 'w-6 h-6' : 'w-[18px] h-[18px]'} />
                  </span>
                  <span className={`block font-semibold tracking-[-0.025em] leading-tight ${big ? 'text-[24px] sm:text-[34px]' : 'text-[15px] sm:text-[18px]'}`}>{h.title}</span>
                  <span className={`block text-white/75 mt-1 line-clamp-2 ${big ? 'text-[13px] sm:text-[14px] max-w-sm' : 'text-[11.5px] hidden sm:block'}`}>{h.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Newest in the busiest hubs */}
      {!q &&
        rows.map(({ hub, items }) => (
          <section key={hub.id} data-reveal>
            <div className="flex items-end justify-between gap-3 mb-4">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-500">
                  <hub.Icon className="w-3.5 h-3.5 text-brand-600" />
                  Newest in
                </p>
                <h2 className="font-display text-[23px] sm:text-[32px] text-[var(--ink)] break-words">{hub.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectCategory(hub.id)}
                className="shrink-0 h-9 sm:h-10 px-3 sm:px-4 rounded-full bg-white ring-1 ring-[var(--hairline)] text-[12.5px] sm:text-[13px] font-semibold text-slate-800 inline-flex items-center gap-1.5 hover:-translate-y-px transition-transform cursor-pointer"
              >
                <span className="hidden sm:inline">See all</span>
                <span className="sm:hidden">All</span> {hub.count}
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
            <div className="-mx-3.5 sm:mx-0 px-3.5 sm:px-0 flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2">
              {items.map((p) => {
                const price = describePrice(p.price);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onOpenPost(p)}
                    className="listing-card group snap-start shrink-0 w-[62%] min-[480px]:w-[44%] sm:w-[260px] rounded-[24px] p-1.5 text-left cursor-pointer"
                  >
                    <span className="relative block aspect-[4/3] rounded-[19px] overflow-hidden bg-slate-200">
                      {p.images?.[0] && (
                        <img src={p.images[0]} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.07]" />
                      )}
                      <span className="card-price absolute bottom-2 left-2 h-8 px-3 rounded-full inline-flex items-center max-w-[85%]">
                        <span className="text-[13px] font-bold tracking-[-0.02em] truncate">{price.text}</span>
                        {p.pricePeriod && <span className="text-[10.5px] font-semibold opacity-60 ml-1 shrink-0">{p.pricePeriod}</span>}
                      </span>
                    </span>
                    <span className="block px-1.5 pt-2.5 pb-1">
                      <span className="block text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink)] truncate">{p.title}</span>
                      <span className="flex items-center gap-1 text-[11.5px] text-slate-500 mt-0.5 min-w-0">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{[p.neighborhood, p.location].filter(Boolean).join(', ')}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

      {/* Agents and sellers */}
      <section data-reveal className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-500">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
              {people.length} {people.length === 1 ? 'person' : 'people'} selling
            </p>
            <h2 className="font-display text-[26px] sm:text-[36px] text-[var(--ink)]">Agents & sellers</h2>
            <p className="text-[13px] text-slate-500 mt-1">Verified accounts are listed first.</p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              id="input-search-agents"
              value={agentSearch}
              onChange={(e) => setAgentSearch(e.target.value)}
              placeholder="Search agents and sellers…"
              className="w-full h-11 pl-10 pr-10 text-[13px] rounded-full bg-white ring-1 ring-slate-900/[0.07] focus:outline-none focus:ring-brand-500/30 focus:shadow-[0_0_0_4px_rgba(255,77,94,0.12)] text-slate-800 placeholder:text-slate-400 transition-all"
            />
            {agentSearch && (
              <button
                type="button"
                id="btn-clear-agent-search"
                onClick={() => setAgentSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {shownPeople.length === 0 ? (
          <div className="p-8 text-center rounded-[28px] bg-white ring-1 ring-[var(--hairline)]">
            <p className="text-sm font-semibold text-slate-700">No one matches &ldquo;{agentSearch}&rdquo;</p>
            <p className="text-xs text-slate-500 mt-1">Try another name, specialty or location.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {shownPeople.map((person, i) => (
              <div
                key={person.id}
                style={{ animationDelay: `${(i % 4) * 60}ms` }}
                className="rise-in listing-card rounded-[24px] p-4 flex flex-col"
              >
                <button type="button" onClick={() => onOpenProfile(person)} className="flex items-center gap-3 text-left cursor-pointer group/p" title={`View ${person.name}'s profile`}>
                  <span className="relative shrink-0">
                    <img src={person.avatar} alt={person.name} className="w-12 h-12 rounded-full object-cover ring-2 ring-white shadow-md transition-transform duration-500 group-hover/p:scale-105" />
                    {person.verified && (
                      <span className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full">
                        <CheckCircle className="w-4 h-4 text-[var(--brand)] fill-[var(--brand)] stroke-white" />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold text-[var(--ink)] truncate group-hover/p:underline">{person.name}</span>
                    <span className="block text-[12px] text-slate-500 truncate">{person.headline}</span>
                  </span>
                </button>
                <div className="flex items-center gap-2 text-[11.5px] text-slate-500 mt-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {person.rating.toFixed(1)}
                  </span>
                  <span>({person.reviewCount})</span>
                  {person.location && (
                    <>
                      <span className="w-1 h-1 rounded-full bg-slate-300" />
                      <span className="truncate">{person.location}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(person)}
                    className="flex-1 h-10 rounded-full bg-slate-900/[0.05] hover:bg-slate-900/[0.09] text-[12.5px] font-semibold text-slate-800 cursor-pointer transition-colors"
                  >
                    View profile
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenContact(person)}
                    className="btn-ink h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-semibold cursor-pointer hover:-translate-y-px transition-transform"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Contact
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {!aq && people.length > shownPeople.length && (
          <p className="text-center text-[12.5px] text-slate-500">
            Showing {shownPeople.length} of {people.length}. Search to find anyone else.
          </p>
        )}
      </section>
    </div>
  );
};
