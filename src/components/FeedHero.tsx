import React, { useMemo } from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { ListingPost } from '../types';
import { useCurrency } from '../utils/currency';

// Homepage hero: oversized display headline, lime stat chip, animated light streaks and the
// newest real listing floating on the right. Every number here comes from live listings.
export const FeedHero: React.FC<{
  posts: ListingPost[];
  onBrowse: () => void;
  onCreate: () => void;
  onOpenPost: (post: ListingPost) => void;
}> = ({ posts, onBrowse, onCreate, onOpenPost }) => {
  const { describePrice } = useCurrency();
  const stats = useMemo(() => {
    const sellers = new Set(posts.map((p) => p.poster?.id).filter(Boolean)).size;
    const categories = new Set(posts.map((p) => p.category)).size;
    return { listings: posts.length, sellers, categories };
  }, [posts]);
  const spotlight = useMemo(
    () =>
      [...posts]
        .filter((p) => p.images?.[0])
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
        .slice(0, 2),
    [posts]
  );

  const lines = [['Find', 'it.'], ['Book', 'it.'], ['Pay', 'protected.']];
  let w = 0;

  return (
    <section
      id="feed-hero"
      className="relative overflow-hidden rounded-[36px] px-5 pt-8 pb-7 sm:px-10 sm:pt-12 sm:pb-10 bg-[linear-gradient(160deg,#eef6f0_0%,#d9eadf_55%,#cfe4d6_100%)] border border-white/70 shadow-[0_40px_90px_-50px_rgba(16,36,26,0.55)]"
    >
      <div aria-hidden="true" className="glow-pulse absolute -top-28 -right-20 w-[26rem] h-[26rem] rounded-full bg-[radial-gradient(circle,rgba(200,240,126,0.55),transparent_65%)]" />
      <div aria-hidden="true" className="absolute -bottom-32 left-1/4 w-[30rem] h-[30rem] rounded-full bg-[radial-gradient(circle,rgba(47,134,87,0.18),transparent_65%)]" />
      <svg aria-hidden="true" className="light-streak pointer-events-none absolute inset-0 w-full h-full" viewBox="0 0 1200 520" preserveAspectRatio="none" fill="none">
        <path d="M-40 380 C 260 250, 520 470, 820 260 S 1160 120, 1260 200" stroke="url(#streakA)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M-60 300 C 240 190, 560 400, 860 210 S 1150 60, 1260 120" stroke="url(#streakA)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M-20 460 C 300 360, 600 520, 900 340 S 1170 240, 1260 300" stroke="url(#streakA)" strokeWidth="1.2" strokeLinecap="round" />
        <defs>
          <linearGradient id="streakA" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#c8f07e" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* Newest real listings, floating (desktop) */}
      {spotlight.length > 0 && (
        <div className="hidden lg:block absolute right-8 xl:right-12 top-1/2 -translate-y-1/2 w-[300px] xl:w-[330px]">
          {spotlight[1] && (
            <button
              type="button"
              onClick={() => onOpenPost(spotlight[1])}
              className="absolute -left-24 bottom-6 w-40 rounded-[22px] overflow-hidden bg-white p-1.5 shadow-[0_24px_50px_-24px_rgba(16,36,26,0.6)] rotate-[-7deg] hover:rotate-[-3deg] cursor-pointer float-y [animation-delay:-2s]"
              aria-label={`Open ${spotlight[1].title}`}
            >
              <img src={spotlight[1].images[0]} alt="" className="w-full h-32 object-cover rounded-[18px]" loading="lazy" />
              <span className="name-tag mt-1.5 max-w-full truncate">{spotlight[1].title}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenPost(spotlight[0])}
            className="zoom-photo float-y relative block w-full text-left rounded-[30px] bg-white p-2 shadow-[0_40px_80px_-36px_rgba(16,36,26,0.7)] rotate-[3deg] hover:rotate-0 cursor-pointer"
            aria-label={`Open ${spotlight[0].title}`}
          >
            <div className="relative overflow-hidden rounded-[24px]">
              <img src={spotlight[0].images[0]} alt="" className="w-full h-72 object-cover" />
              <span className="chip-lime absolute top-3 left-3">Just listed</span>
            </div>
            <div className="flex items-center justify-between gap-2 px-2 pt-2.5 pb-1">
              <span className="name-tag max-w-[60%] truncate">{spotlight[0].title}</span>
              <span className="text-sm font-black text-[var(--ink)] truncate">{describePrice(spotlight[0].price).text}</span>
            </div>
          </button>
        </div>
      )}

      <div className="relative max-w-3xl lg:max-w-[56%]">
        <span className="chip-lime rise-in">
          <span className="font-black">{stats.listings}</span> live {stats.listings === 1 ? 'listing' : 'listings'}
          <span className="opacity-40">|</span>
          <span className="font-black">{stats.sellers}</span> {stats.sellers === 1 ? 'seller' : 'sellers'}
        </span>
        <h1 className="font-display mt-5 text-[44px] sm:text-[76px] xl:text-[88px] text-[var(--ink)]">
          {lines.map((line, li) => (
            <span key={li} className="block overflow-hidden pb-1">
              {line.map((word) => (
                <span key={word + li} className="word-up mr-[0.22em]" style={{ '--d': `${w++ * 70}ms` } as React.CSSProperties}>
                  {word}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p className="rise-in mt-4 text-[15px] sm:text-lg text-[var(--ink-2)] max-w-lg leading-relaxed [animation-delay:350ms]">
          Homes, shops, barbers and services from verified agents. Every crypto payment is held in AgentsHQ escrow until you confirm delivery.
        </p>
        <div className="rise-in mt-6 flex flex-wrap items-center gap-3 [animation-delay:450ms]">
          <button type="button" onClick={onBrowse} className="btn-cta">
            Discover more
            <span className="cta-dot">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="h-12 px-5 rounded-full text-sm font-black text-[var(--ink)] bg-white/80 border border-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            List for free
          </button>
        </div>
        <div className="rise-in mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-bold text-[var(--ink-2)] [animation-delay:550ms]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-600" /> Escrow until delivery
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" /> {stats.categories} {stats.categories === 1 ? 'category' : 'categories'} live
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" /> Receipts on Hive
          </span>
        </div>
      </div>
    </section>
  );
};
