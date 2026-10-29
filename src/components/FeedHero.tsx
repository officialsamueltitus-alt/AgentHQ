import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { ListingPost } from '../types';
import { categoryIcon } from './categoryIcon';
import { categoryName } from '../data/categories';

// Homepage hero: a calm centred headline over a fanned stack of the newest real listings, with
// "@seller" bubbles. The cards fan out when the page opens and lift when you point at them.
// Nothing here is made up: cards are real listings (or plain category tiles while there are
// too few listings with photos), and the counts come from live listings.

type FanItem = { kind: 'post'; post: ListingPost } | { kind: 'tile'; id: string; label: string };

const TILE_IDS: { id: string; label: string; tone: string }[] = [
  { id: 'property', label: 'Homes', tone: 'from-rose-500 to-red-700' },
  { id: 'shops', label: 'Shops', tone: 'from-slate-700 to-slate-950' },
  { id: 'realestate', label: 'Real Estate', tone: 'from-red-500 to-rose-800' },
  { id: 'barbers', label: 'Barbers', tone: 'from-zinc-600 to-zinc-900' },
  { id: 'services', label: 'Services', tone: 'from-red-400 to-red-700' },
  { id: 'foodies', label: 'Foodies', tone: 'from-slate-500 to-slate-800' },
  { id: 'solutions', label: 'Solutions', tone: 'from-rose-400 to-rose-700' },
];

const handle = (name?: string) =>
  `@${(name || 'seller')
    .trim()
    .split(/\s+/)[0]
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 14) || 'seller'}`;

export const FeedHero: React.FC<{
  posts: ListingPost[];
  onBrowse: () => void;
  onCreate: () => void;
  onOpenPost: (post: ListingPost) => void;
}> = ({ posts, onBrowse, onCreate, onOpenPost }) => {
  const stats = useMemo(() => {
    const sellers = new Set(posts.map((p) => p.poster?.id).filter(Boolean)).size;
    return { listings: posts.length, sellers };
  }, [posts]);

  // Up to 7 cards: the newest listings with photos, topped up with category tiles.
  const items = useMemo<FanItem[]>(() => {
    const withPhotos = [...posts]
      .filter((p) => p.images?.[0])
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
      .slice(0, 7)
      .map((post) => ({ kind: 'post' as const, post }));
    const tiles = TILE_IDS.slice(0, Math.max(0, 7 - withPhotos.length)).map((t) => ({ kind: 'tile' as const, id: t.id, label: t.label }));
    // Real listings in the middle of the fan, tiles on the outside.
    const all: FanItem[] = [...withPhotos, ...tiles];
    const ordered: FanItem[] = [];
    all.forEach((it, i) => (i % 2 === 0 ? ordered.push(it) : ordered.unshift(it)));
    return ordered;
  }, [posts]);

  const [spread, setSpread] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSpread(true), 120);
    return () => clearTimeout(t);
  }, []);

  // Desktop: the fan drifts gently toward the pointer (skipped for touch and reduced motion).
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({ x: +(((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3), y: +(((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3) });
  };

  const mid = (items.length - 1) / 2;
  const posted = items.map((it, i) => ({ it, o: i - mid })).filter((x) => x.it.kind === 'post');
  // Bubbles over two real listings, one each side of the centre.
  const leftBubble = posted.filter((x) => x.o < 0).sort((a, b) => a.o - b.o)[0] || null;
  const rightBubble = posted.filter((x) => x.o > 0).sort((a, b) => b.o - a.o)[0] || null;
  // Same seller on both sides: the second bubble names the category instead of repeating them.
  const rightText =
    rightBubble?.it.kind === 'post'
      ? leftBubble?.it.kind === 'post' && handle(leftBubble.it.post.poster?.name) === handle(rightBubble.it.post.poster?.name)
        ? categoryName(rightBubble.it.post)
        : handle(rightBubble.it.post.poster?.name)
      : '';

  const headline = [['Find', 'it,', 'book', 'it,'], ['pay', 'protected.']];
  let w = 0;

  return (
    <section
      id="feed-hero"
      onPointerMove={onPointerMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      style={{ '--px': tilt.x, '--py': tilt.y } as React.CSSProperties}
      className="relative overflow-x-clip -mx-3.5 sm:mx-0 px-4 pt-4 pb-6 sm:px-10 sm:pt-8 sm:pb-10 text-center"
    >
      <div aria-hidden="true" className="hero-grain absolute inset-0 pointer-events-none" />

      <span className="rise-in relative inline-flex items-center gap-2 h-8 px-3.5 rounded-full bg-white border border-[var(--hairline)] text-[12px] font-semibold text-slate-600 shadow-[0_6px_16px_-12px_rgba(15,23,42,0.4)]">
        <span className="relative flex w-2 h-2">
          <span className="absolute inset-0 rounded-full bg-brand-500 animate-ping opacity-60" />
          <span className="relative w-2 h-2 rounded-full bg-brand-500" />
        </span>
        {stats.listings} live {stats.listings === 1 ? 'listing' : 'listings'} · {stats.sellers} {stats.sellers === 1 ? 'seller' : 'sellers'}
      </span>

      <h1 className="font-display relative mt-5 mx-auto max-w-4xl text-[31px] min-[360px]:text-[36px] min-[400px]:text-[40px] leading-[1.02] sm:text-[60px] lg:text-[76px] text-[var(--ink)]">
        {headline.map((line, li) => (
          <span key={li} className="block overflow-hidden pb-[0.08em]">
            {line.map((word) => (
              <span key={word + li + w} className="word-up mr-[0.22em] last:mr-0" style={{ '--d': `${w++ * 60}ms` } as React.CSSProperties}>
                {word}
              </span>
            ))}
          </span>
        ))}
      </h1>

      {/* Fanned stack of the newest listings */}
      <div className={`hero-fan relative mx-auto mt-8 sm:mt-10 ${spread ? 'is-spread' : ''}`} role="list" aria-label="Newest listings">
        {items.map((it, i) => {
          const o = i - mid;
          const far = Math.abs(o) > 2;
          const style = {
            '--o': o,
            '--r': `${o * 6.5}deg`,
            '--y': `${o * o * 5}px`,
            '--delay': `${Math.round(Math.abs(o) * 70)}ms`,
            zIndex: 10 - Math.round(Math.abs(o) * 2),
          } as React.CSSProperties;
          return (
            <div key={it.kind === 'post' ? it.post.id : it.id} role="listitem" className={`fan-card ${far ? 'hidden sm:block' : ''}`} style={style}>
              {it.kind === 'post' ? (
                <button
                  type="button"
                  onClick={() => onOpenPost(it.post)}
                  aria-label={`Open ${it.post.title}`}
                  className="fan-face group block w-full h-full rounded-[18px] sm:rounded-[22px] overflow-hidden bg-white p-1 sm:p-1.5 cursor-pointer"
                >
                  <span className="relative block w-full h-full overflow-hidden rounded-[14px] sm:rounded-[17px]">
                    <img src={it.post.images[0]} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <span className="absolute inset-x-0 bottom-0 p-1.5 sm:p-2 bg-gradient-to-t from-black/60 to-transparent text-left opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <span className="block text-[10px] sm:text-[11px] font-bold text-white leading-tight line-clamp-2">{it.post.title}</span>
                      <span className="block text-[9px] text-white/75">{categoryName(it.post)}</span>
                    </span>
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBrowse}
                  aria-label={`Browse ${it.label}`}
                  className={`fan-face block w-full h-full rounded-[18px] sm:rounded-[22px] overflow-hidden p-1 sm:p-1.5 bg-white cursor-pointer`}
                >
                  <span className={`flex flex-col items-center justify-center gap-2 w-full h-full rounded-[14px] sm:rounded-[17px] bg-gradient-to-br ${TILE_IDS.find((t) => t.id === it.id)?.tone || 'from-slate-600 to-slate-900'} text-white`}>
                    <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-white/15 flex items-center justify-center">{categoryIcon(it.id, 'w-5 h-5 sm:w-6 sm:h-6')}</span>
                    <span className="text-[11px] sm:text-sm font-bold tracking-tight">{it.label}</span>
                  </span>
                </button>
              )}
            </div>
          );
        })}
        {leftBubble && leftBubble.it.kind === 'post' && (
          <span className="fan-bubble fan-bubble-red" style={{ '--o': leftBubble.o, '--bd': '650ms' } as React.CSSProperties}>
            {handle(leftBubble.it.post.poster?.name)}
          </span>
        )}
        {rightBubble && rightBubble.it.kind === 'post' && (
          <span className="fan-bubble fan-bubble-ink" style={{ '--o': rightBubble.o, '--bd': '820ms' } as React.CSSProperties}>
            {rightText}
          </span>
        )}
      </div>

      <p className="rise-in relative mx-auto mt-3 sm:mt-10 max-w-md text-[14px] sm:text-[15px] leading-relaxed text-slate-600 [animation-delay:350ms]">
        Homes, shops, real estate, barbers and services from verified agents. Every payment is held in AgentsHQ escrow until you confirm delivery.
      </p>

      <div className="rise-in relative mt-6 flex flex-wrap items-center justify-center gap-2.5 [animation-delay:450ms]">
        <button
          type="button"
          onClick={onCreate}
          className="hero-ink-btn group inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[#0b0f19] text-white text-[13.5px] font-semibold shadow-[0_14px_28px_-14px_rgba(11,15,25,0.8)] hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          List for free
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </button>
        <button
          type="button"
          onClick={onBrowse}
          className="inline-flex items-center h-11 px-5 rounded-full bg-slate-900/[0.05] text-slate-800 text-[13.5px] font-semibold hover:bg-slate-900/[0.08] transition-colors cursor-pointer"
        >
          Explore listings
        </button>
      </div>

      <p className="rise-in relative mt-6 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500 [animation-delay:550ms]">
        <ShieldCheck className="w-3.5 h-3.5 text-brand-600" /> Escrow-protected · Pay in NGN or Hive · Receipts on Hive
      </p>
    </section>
  );
};
