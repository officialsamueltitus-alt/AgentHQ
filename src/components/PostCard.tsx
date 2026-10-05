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
      case 'barbers':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'services':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'solutions':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-red-50 text-red-700 border-red-200';
    }
  };

  const typeLabel = (post.categoryLabel || post.category).replace(new RegExp(`^${post.type}\\s+`, 'i'), '');
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <article
      id={`post-card-${post.id}`}
      style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
      className={`feed-card rise-in glass-card glass-card-hover rounded-[28px] overflow-hidden flex flex-col group p-2 ${isFeaturedNow(post) ? 'featured-glow' : ''}`}
    >
      {/* Photo */}
      <div className="relative w-full aspect-[4/3] rounded-[22px] bg-slate-200 overflow-hidden cursor-pointer select-none" onClick={() => onOpenDetail(post)}>
        <img
          src={post.images[currentImageIndex]}
          alt={post.title}
          className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10 pointer-events-none" />

        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-1 flex-wrap items-center gap-1.5 min-w-0">
            {isFeaturedNow(post) && (
              <span className="featured-badge-glow text-[10px] font-black tracking-wide px-2.5 h-7 inline-flex items-center rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white">
                Featured
              </span>
            )}
            <span className="photo-chip text-[11px] font-bold h-7 px-2.5 inline-flex items-center rounded-full max-w-full">
              <span className="truncate">
                {post.type} · <span className="capitalize">{typeLabel}</span>
              </span>
            </span>
          </div>
          <button
            id={`btn-bookmark-${post.id}`}
            type="button"
            onClick={handleBookmarkClick}
            className={`pointer-events-auto w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${post.isBookmarked ? 'bg-amber-400 text-white shadow-lg' : 'photo-chip text-slate-800'}`}
            title={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
            aria-label={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
          >
            <Bookmark className={`w-4 h-4 ${post.isBookmarked ? 'fill-white' : ''}`} />
          </button>
        </div>

        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 pointer-events-none">
          <div className="photo-chip rounded-2xl px-3 py-1.5 flex items-baseline gap-1 max-w-[75%]">
            <span className="text-[17px] font-black tracking-tight truncate">{price.text}</span>
            {post.pricePeriod && <span className="text-[11px] font-semibold text-slate-500">{post.pricePeriod}</span>}
          </div>
          <span className="photo-chip-dark text-[10px] font-bold h-6 px-2 inline-flex items-center gap-1 rounded-full shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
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
          <h3 className="text-[17px] font-black text-slate-950 tracking-tight leading-snug line-clamp-2">{post.title}</h3>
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
            <button
              id={`btn-like-${post.id}`}
              type="button"
              onClick={handleLikeClick}
              className={`h-9 px-2.5 rounded-full inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer ${hasLiked || likeAnimating ? 'text-[var(--brand)] bg-red-500/10' : 'text-slate-500 hover:bg-slate-900/5'}`}
              title={hasLiked ? 'You liked this listing' : 'Like this listing'}
            >
              <Heart className={`w-4 h-4 transition-transform duration-300 ${hasLiked || likeAnimating ? 'fill-[var(--brand)]' : ''} ${likeAnimating ? 'scale-135' : 'scale-100'}`} />
              <span>{post.likesCount}</span>
            </button>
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
  );
};
