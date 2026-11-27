import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Megaphone, Sparkles, Info } from 'lucide-react';
import { HiveMark } from './hive/HiveMark';

export interface UpdateBanner {
  title: string;
  text: string;
  tone: 'hive' | 'emerald' | 'ink' | 'amber' | 'sky';
}

const TONES: Record<UpdateBanner['tone'], { bg: string; Icon: React.FC<{ className?: string }> }> = {
  hive: { bg: 'bg-[radial-gradient(130%_160%_at_0%_0%,#ff4d5e_0%,#c8102e_50%,#7a0f26_100%)]', Icon: ({ className }) => <HiveMark tone="black" className={className} /> },
  emerald: { bg: 'bg-[radial-gradient(130%_160%_at_0%_0%,#047857_0%,#064e3b_55%,#0f172a_100%)]', Icon: Sparkles },
  ink: { bg: 'bg-[radial-gradient(130%_160%_at_0%_0%,#c8102e_0%,#0b0f19_60%,#07120c_100%)]', Icon: Info },
  amber: { bg: 'bg-[radial-gradient(130%_160%_at_0%_0%,#b45309_0%,#78350f_55%,#1c1917_100%)]', Icon: Megaphone },
  sky: { bg: 'bg-[radial-gradient(130%_160%_at_0%_0%,#0369a1_0%,#0c4a6e_55%,#0f172a_100%)]', Icon: Info },
};

const INTERVAL_MS = 5000;

// Rotating update banners at the top of the homepage (three slides, set in /admin). They move
// on their own in a continuous loop; hovering or touching pauses them, and you can swipe.
export const UpdatesBanner: React.FC<{ banners: UpdateBanner[] }> = ({ banners }) => {
  const slides = banners.filter((b) => b && (b.title || b.text)).slice(0, 3);
  const count = slides.length;
  // One extra copy of the first slide at the end makes the loop seamless.
  const track = count > 1 ? [...slides, slides[0]] : slides;
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (to: number) => {
      setAnimate(true);
      setIndex(to);
    },
    []
  );

  useEffect(() => {
    if (count < 2 || paused) return;
    const t = setInterval(() => go(index + 1), INTERVAL_MS);
    return () => clearInterval(t);
  }, [count, paused, index, go]);

  // After sliding onto the copy of the first slide, jump back to the real one without animating.
  const onTransitionEnd = () => {
    if (index >= count) {
      setAnimate(false);
      setIndex(0);
    }
  };
  useEffect(() => {
    if (!animate) {
      const r = requestAnimationFrame(() => setAnimate(true));
      return () => cancelAnimationFrame(r);
    }
  }, [animate]);

  if (!count) return null;
  const active = index % count;

  return (
    <section
      id="updates-banner"
      aria-roledescription="carousel"
      aria-label="AgentsHQ updates"
      data-reveal
      className="relative overflow-hidden rounded-[24px] shadow-[0_20px_50px_-30px_rgba(15,23,42,0.7)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        setPaused(true);
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        setPaused(false);
        if (start == null || end == null || Math.abs(end - start) < 40 || count < 2) return;
        go(end < start ? index + 1 : (active - 1 + count) % count);
      }}
    >
      <div
        className={`flex ${animate ? 'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none' : ''}`}
        style={{ transform: `translateX(-${index * 100}%)` }}
        onTransitionEnd={onTransitionEnd}
      >
        {track.map((b, i) => {
          const tone = TONES[b.tone] || TONES.ink;
          return (
            <div
              key={i}
              className={`update-slide w-full shrink-0 px-4 py-3.5 sm:px-6 sm:py-4 text-white flex items-center gap-3 ${tone.bg}`}
              aria-hidden={i % count !== active || (count > 1 && i === count)}
              role="group"
              aria-roledescription="slide"
              aria-label={`${(i % count) + 1} of ${count}`}
            >
              <span className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <tone.Icon className="w-5 h-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm sm:text-base font-black leading-tight truncate">{b.title}</span>
                <span className="block text-[11px] sm:text-xs text-white/75 leading-snug line-clamp-2">{b.text}</span>
              </span>
            </div>
          );
        })}
      </div>
      {count > 1 && (
        <div className="absolute bottom-1.5 right-3 flex items-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show update ${i + 1}`}
              aria-current={i === active}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${i === active ? 'w-5 bg-[#ffe4e6]' : 'w-1.5 bg-white/40 hover:bg-white/70'}`}
            />
          ))}
        </div>
      )}
    </section>
  );
};
