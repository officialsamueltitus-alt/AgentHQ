import { isFeaturedNow } from '../lib/api';
import { CommissionBanner } from './CommissionBanner';
import React, { useState } from 'react';
import { 
  Heart, 
  Bookmark, 
  Share2, 
  MessageCircle, 
  MapPin, 
  CheckCircle, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles,
  ShieldCheck,
  Eye,
  Star,
  Users,
  Award
} from 'lucide-react';
import { ListingPost, PosterProfile } from '../types';
import { canonicalCategory } from '../data/categories';
import { useCurrency } from '../utils/currency';
import { TIER_DEFINITIONS } from '../utils/tierSystem';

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
  const [isExpandedDesc, setIsExpandedDesc] = useState(false);
  const { describePrice } = useCurrency();
  const price = describePrice(post.price);
  const tierDef = TIER_DEFINITIONS[(post.poster.tier ?? 0) as 0 | 1 | 2] || TIER_DEFINITIONS[0];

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

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'shops':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'property':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'realestate':
        return 'bg-violet-50 text-violet-700 border-violet-200';
      case 'barbers':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'services':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'solutions':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-brand-50 text-brand-700 border-brand-200';
    }
  };

  const typeLabel = (post.categoryLabel || (canonicalCategory(post.category) === 'realestate' ? 'Real Estate' : post.category)).replace(new RegExp(`^${post.type}\\s+`, 'i'), '');
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div data-reveal style={{ '--reveal-delay': `${(index % 3) * 90}ms` } as React.CSSProperties} className="h-full">
    <article
      id={`post-card-${post.id}`}
      className={`feed-card h-full glass-card glass-card-hover rounded-[28px] overflow-hidden flex flex-col group p-2 ${isFeaturedNow(post) ? 'featured-glow' : ''}`}
    >
      {/* Photo */}
      <div className="relative w-full aspect-[4/3] rounded-[22px] bg-slate-200 overflow-hidden cursor-pointer select-none" onClick={() => onOpenDetail(post)}>
        <img
          src={post.images[currentImageIndex]}
          alt={post.title}
          className="w-full h-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />

        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-1 flex-wrap items-center gap-1.5 min-w-0">
            {isFeaturedNow(post) && (
              <span className="featured-badge-glow text-[10px] font-black tracking-wide px-2.5 h-7 inline-flex items-center rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white">
                Featured
              </span>
            )}
          </div>
<div className="flex flex-col items-center gap-1.5 shrink-0">
            <button
              id={`btn-like-${post.id}`}
              type="button"
              onClick={handleLikeClick}
              className={`pointer-events-auto w-10 h-10 rounded-full flex items-center justify-center shadow-[0_8px_20px_-8px_rgba(0,0,0,0.45)] hover:scale-110 cursor-pointer ${hasLiked ? 'bg-[#e11d2e] text-[#ffe4e6]' : 'bg-[#ffffff] text-[#e11d2e]'}`}
              title={hasLiked ? 'You liked this listing' : 'Like this listing'}
              aria-label={hasLiked ? 'Unlike listing' : 'Like listing'}
              aria-pressed={!!hasLiked}
            >
              <Heart className={`w-[18px] h-[18px] ${hasLiked ? 'fill-current' : ''} ${likeAnimating ? 'heart-pop' : ''}`} />
            </button>
            <button
              id={`btn-bookmark-${post.id}`}
              type="button"
              onClick={handleBookmarkClick}
              className={`pointer-events-auto w-10 h-10 rounded-full flex items-center justify-center shadow-[0_8px_20px_-8px_rgba(0,0,0,0.45)] hover:scale-110 cursor-pointer ${post.isBookmarked ? 'bg-[#ffe4e6] text-[#e11d2e]' : 'bg-[#ffffff]/90 text-[#e11d2e]'}`}
              title={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
              aria-label={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
            >
              <Bookmark className={`w-4 h-4 ${post.isBookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 pointer-events-none">
          <span className="name-tag max-w-[62%] shadow-[0_8px_18px_-8px_rgba(0,0,0,0.5)]">
            <span className="truncate">{post.type} · <span className="capitalize">{typeLabel}</span></span>
          </span>
          <span className="photo-chip text-[10px] font-bold h-6 px-2 inline-flex items-center gap-1 rounded-full shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
            {post.availability}
          </span>
        </div>

        {post.images.length > 1 && (
          <>
            <button
              id={`btn-prev-img-${post.id}`}
              type="button"
              onClick={prevImage}
              aria-label="Previous image"
              className="photo-chip absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-90 transition-opacity"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              id={`btn-next-img-${post.id}`}
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className="photo-chip absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-90 transition-opacity"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-14 left-1/2 -translate-x-1/2 flex items-center gap-1 pointer-events-none">
              {post.images.map((_, idx) => (
                <span key={idx} className={`h-1.5 rounded-full transition-all ${idx === currentImageIndex ? 'bg-white w-4' : 'bg-white/60 w-1.5'}`} />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Body */}
      <div className="px-2.5 pt-3 pb-1.5 flex-1 flex flex-col">
        <div onClick={() => onOpenDetail(post)} className="cursor-pointer">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[17px] font-black text-slate-950 tracking-tight leading-snug line-clamp-2 min-w-0">{post.title}</h3>
            <p className="shrink-0 text-right leading-none pt-0.5">
              <span className="block text-[18px] font-black tracking-tight text-[var(--ink)] max-w-[9.5rem] truncate">{price.text}</span>
              {post.pricePeriod && <span className="block text-[11px] font-semibold text-slate-500 mt-0.5">{post.pricePeriod}</span>}
            </p>
          </div>
          <p className="flex items-center gap-1 text-[13px] text-slate-500 mt-1 font-medium truncate">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{[post.neighborhood, post.location].filter(Boolean).join(', ')}</span>
          </p>
          {post.description && (
            <p className="text-[13px] text-slate-600 mt-2 leading-relaxed">
              {isExpandedDesc || post.description.length <= 110 ? post.description : `${post.description.slice(0, 110)}…`}
              {post.description.length > 110 && (
                <button type="button" onClick={stop(() => setIsExpandedDesc(!isExpandedDesc))} className="ml-1 text-slate-900 font-bold hover:underline">
                  {isExpandedDesc ? 'Less' : 'More'}
                </button>
              )}
            </p>
          )}
          {post.features.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {post.features.slice(0, 3).map((feature, i) => (
                <span key={i} className="text-[11px] font-semibold text-slate-600 bg-slate-900/[0.045] px-2 py-0.5 rounded-full">
                  {feature}
                </span>
              ))}
            </div>
          )}
          <div className="mt-3">
            <CommissionBanner post={post} />
          </div>
        </div>

        {/* Poster + actions */}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[var(--hairline)]">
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
              <span className="block text-[12px] font-bold text-slate-900 truncate group-hover/poster:underline">{post.poster.name}</span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500">
                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                <span>{post.poster.rating.toFixed(1)}</span>
                <span className="truncate">· {post.createdAt}</span>
              </span>
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <span className="h-9 px-2 inline-flex items-center gap-1 text-xs font-bold text-slate-500" title={`${post.likesCount} likes`}>
              <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-[var(--brand)] text-[var(--brand)]' : ''}`} />
              {post.likesCount}
            </span>
            <button
              id={`btn-share-post-${post.id}`}
              type="button"
              onClick={stop(() => onOpenShare(post))}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-900/5 cursor-pointer"
              title="Share listing"
              aria-label="Share listing"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              id={`btn-contact-me-${post.id}`}
              type="button"
              onClick={stop(() => onOpenContact(post))}
              className="btn-ink h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-black cursor-pointer"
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
