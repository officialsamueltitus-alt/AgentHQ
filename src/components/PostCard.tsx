import { isFeaturedNow } from '../lib/api';
import { CommissionBanner } from './CommissionBanner';
import React, { useState } from 'react';
import { Heart, Bookmark, Share2, MessageCircle, MapPin, CheckCircle, ChevronLeft, ChevronRight, Star, ArrowUpRight } from 'lucide-react';
import { ListingPost, PosterProfile } from '../types';
import { canonicalCategory } from '../data/categories';
import { useCurrency } from '../utils/currency';

interface PostCardProps {
  post: ListingPost;
  hasLiked?: boolean;
  onLikeToggle: (postId: string) => void;
  onBookmarkToggle?: (postId: string) => void;
  onOpenContact: (post: ListingPost) => void;
  onOpenShare: (post: ListingPost) => void;
  onOpenDetail: (post: ListingPost) => void;
  onOpenProfile: (poster: PosterProfile) => void;
  // Position in the feed (for a gentle staggered entrance on first paint).
  index?: number;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  hasLiked,
  onLikeToggle,
  onBookmarkToggle,
  onOpenContact,
  onOpenShare,
  onOpenDetail,
  onOpenProfile,
  index = 0,
}) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [likeAnimating, setLikeAnimating] = useState(false);
  const { describePrice } = useCurrency();
  const price = describePrice(post.price);

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % post.images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + post.images.length) % post.images.length);
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasLiked) {
      setLikeAnimating(true);
      setTimeout(() => setLikeAnimating(false), 400);
    }
    onLikeToggle(post.id);
  };

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onBookmarkToggle?.(post.id);
  };

  const typeLabel = (post.categoryLabel || (canonicalCategory(post.category) === 'realestate' ? 'Real Estate' : post.category)).replace(new RegExp(`^${post.type}\\s+`, 'i'), '');
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  const place = [post.neighborhood, post.location].filter(Boolean).join(', ');

  // Gallery-style card: a big photo with the price on it, a calm title block and one slim
  // seller row. Everything else (features, full description) lives in the listing view.
  return (
    <div data-reveal style={{ '--reveal-delay': `${(index % 3) * 90}ms` } as React.CSSProperties} className="h-full">
    <article
      id={`post-card-${post.id}`}
      className={`feed-card listing-card h-full rounded-[28px] flex flex-col group p-1.5 ${isFeaturedNow(post) ? 'featured-glow' : ''}`}
    >
      {/* Photo */}
      <div className="relative w-full aspect-[5/4] rounded-[23px] bg-slate-200 overflow-hidden cursor-pointer select-none" onClick={() => onOpenDetail(post)}>
        <img
          src={post.images[currentImageIndex]}
          alt={post.title}
          className="w-full h-full object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.07]"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.18)_0%,transparent_30%,transparent_60%,rgba(0,0,0,0.35)_100%)] pointer-events-none" />

        {/* Top: what it is · like + save */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-1 flex-wrap items-center gap-1.5 min-w-0">
            {isFeaturedNow(post) && (
              <span className="featured-badge-glow text-[10px] font-black tracking-wide px-2.5 h-7 inline-flex items-center rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white">
                Featured
              </span>
            )}
            <span className="card-chip max-w-full h-7 px-2.5 inline-flex items-center rounded-full text-[11px] font-semibold">
              <span className="truncate">
                {post.type} · <span className="capitalize">{typeLabel}</span>
              </span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              id={`btn-bookmark-${post.id}`}
              type="button"
              onClick={handleBookmarkClick}
              className={`card-round pointer-events-auto w-9 h-9 rounded-full flex items-center justify-center hover:scale-110 transition-transform cursor-pointer ${post.isBookmarked ? '!bg-[#ffe4e6] text-[#e11d2e]' : 'text-slate-800'}`}
              title={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
              aria-label={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
            >
              <Bookmark className={`w-4 h-4 ${post.isBookmarked ? 'fill-current' : ''}`} />
            </button>
            <button
              id={`btn-like-${post.id}`}
              type="button"
              onClick={handleLikeClick}
              className={`card-round pointer-events-auto w-9 h-9 rounded-full flex items-center justify-center hover:scale-110 transition-transform cursor-pointer ${hasLiked ? '!bg-[#e11d2e] text-white' : 'text-[#e11d2e]'}`}
              title={hasLiked ? 'You liked this listing' : 'Like this listing'}
              aria-label={hasLiked ? 'Unlike listing' : 'Like listing'}
              aria-pressed={!!hasLiked}
            >
              <Heart className={`w-[17px] h-[17px] ${hasLiked ? 'fill-current' : ''} ${likeAnimating ? 'heart-pop' : ''}`} />
            </button>
          </div>
        </div>

        {/* Bottom: price on the photo · "open" arrow on hover */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 pointer-events-none">
          <span className="card-price inline-flex items-baseline gap-1 h-9 px-3.5 rounded-full max-w-[75%]">
            <span className="text-[15px] font-bold tracking-[-0.02em] truncate leading-9">{price.text}</span>
            {post.pricePeriod && <span className="text-[11px] font-semibold opacity-60 shrink-0">{post.pricePeriod}</span>}
          </span>
          <span className="w-9 h-9 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 opacity-0 translate-y-2 scale-90 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 transition-all duration-500 [@media(hover:none)]:hidden">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>

        {post.images.length > 1 && (
          <>
            <button
              id={`btn-prev-img-${post.id}`}
              type="button"
              onClick={prevImage}
              aria-label="Previous image"
              className="card-round absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-slate-800 opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-90 transition-opacity"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              id={`btn-next-img-${post.id}`}
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className="card-round absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-slate-800 opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-90 transition-opacity"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-14 left-1/2 -translate-x-1/2 flex items-center gap-1 pointer-events-none">
              {post.images.map((_, idx) => (
                <span key={idx} className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentImageIndex ? 'bg-white w-4' : 'bg-white/60 w-1.5'}`} />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Body */}
      <div className="px-2.5 pt-3 pb-1.5 flex-1 flex flex-col">
        <div onClick={() => onOpenDetail(post)} className="cursor-pointer">
          <h3 className="text-[16.5px] font-semibold text-[var(--ink)] tracking-[-0.02em] leading-snug line-clamp-2">{post.title}</h3>
          <p className="flex items-center gap-1.5 text-[12.5px] text-slate-500 mt-1 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{place}</span>
            {post.availability && (
              <>
                <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                <span className="inline-flex items-center gap-1 shrink-0 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                  {post.availability}
                </span>
              </>
            )}
          </p>
          {post.description && <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed line-clamp-2">{post.description}</p>}
          <CommissionBanner post={post} variant="chip" />
        </div>

        {/* Seller + actions */}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={stop(() => onOpenProfile(post.poster))} className="flex items-center gap-2 min-w-0 cursor-pointer group/poster" title={`View ${post.poster.name}'s profile`}>
            <span className="relative shrink-0">
              <img src={post.poster.avatar} alt={post.poster.name} className="w-8 h-8 rounded-full object-cover ring-2 ring-white shadow-sm" />
              {post.poster.verified && (
                <span className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full">
                  <CheckCircle className="w-3.5 h-3.5 text-[var(--brand)] fill-[var(--brand)] stroke-white" />
                </span>
              )}
            </span>
            <span className="min-w-0 text-left">
              <span className="block text-[12px] font-semibold text-slate-900 truncate group-hover/poster:underline">{post.poster.name}</span>
              <span className="flex items-center gap-1 text-[10.5px] text-slate-500">
                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                <span>{post.poster.rating.toFixed(1)}</span>
                <span className="truncate">· {post.createdAt}</span>
              </span>
            </span>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <span className="h-9 px-1.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-500" title={`${post.likesCount} likes`}>
              <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-[var(--brand)] text-[var(--brand)]' : ''}`} />
              {post.likesCount}
            </span>
            <button
              id={`btn-share-post-${post.id}`}
              type="button"
              onClick={stop(() => onOpenShare(post))}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-900/5 hover:text-slate-900 cursor-pointer transition-colors"
              title="Share listing"
              aria-label="Share listing"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              id={`btn-contact-me-${post.id}`}
              type="button"
              onClick={stop(() => onOpenContact(post))}
              className="btn-ink ml-0.5 h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer hover:-translate-y-px transition-transform"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Contact
            </button>
          </div>
        </div>
      </div>
    </article>
    </div>
  );
};
