import { isFeaturedNow } from '../lib/api';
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
}) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [likeAnimating, setLikeAnimating] = useState(false);
  const [isExpandedDesc, setIsExpandedDesc] = useState(false);
  const { formatPrice } = useCurrency();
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

  return (
    <article
      id={`post-card-${post.id}`}
      className={`glass-card glass-card-hover rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col group ${
        isFeaturedNow(post) ? 'featured-glow' : ''
      }`}
    >
      {/* Poster Information Header */}
      <div className="p-3.5 sm:p-4 pb-2.5 flex items-center justify-between gap-2 border-b border-white/40">
        <div className="flex items-center space-x-2.5 min-w-0">
          {/* Profile Picture (Tap opens profile) */}
          <div 
            onClick={(e) => {
              e.stopPropagation();
              onOpenProfile(post.poster);
            }}
            className="relative cursor-pointer shrink-0 group/avatar"
            title={`View ${post.poster.name}'s Profile`}
          >
            <img
              src={post.poster.avatar}
              alt={post.poster.name}
              className="w-11 h-11 rounded-full object-cover ring-2 ring-red-500/30 group-hover/avatar:ring-red-600 transition-all active:scale-95"
            />
            {post.poster.verified && (
              <div className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full p-0.5 shadow-xs">
                <CheckCircle className="w-3.5 h-3.5 text-red-600 fill-red-600 text-white" />
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center space-x-1.5">
              <h4 
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenProfile(post.poster);
                }}
                className="font-bold text-sm text-slate-900 hover:text-red-600 cursor-pointer transition-colors truncate"
              >
                {post.poster.name}
              </h4>
              {/* User Rating Badge */}
              <span 
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenProfile(post.poster);
                }}
                className="inline-flex items-center space-x-0.5 text-amber-500 hover:text-amber-600 font-black text-[11px] cursor-pointer shrink-0"
              >
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span>{post.poster.rating.toFixed(1)}</span>
              </span>

              {/* Poster Role Badge (external users only see user role, not earnings or activity breakdown) */}
              <span 
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenProfile(post.poster);
                }}
                className={`inline-flex items-center space-x-0.5 font-bold text-[10px] px-1.5 py-0.5 rounded cursor-pointer shrink-0 transition-colors ${
                  post.poster.tier === 2 
                    ? 'text-amber-800 bg-amber-500/15 border border-amber-300/80 hover:bg-amber-500/25'
                    : post.poster.tier === 1
                    ? 'text-indigo-700 bg-indigo-500/15 border border-indigo-200/80 hover:bg-indigo-500/25'
                    : 'text-slate-700 bg-slate-200/50 border border-slate-300/60 hover:bg-slate-200/70'
                }`}
                title={`Role: ${tierDef.title}`}
              >
                <Award className="w-2.5 h-2.5 text-current" />
                <span>{tierDef.badge}</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">{post.poster.headline}</p>
            <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 mt-0.5">
              <span>{post.createdAt}</span>
              <span>•</span>
              <span className="flex items-center text-slate-500 truncate">
                <MapPin className="w-3 h-3 text-red-500 mr-0.5 inline shrink-0" />
                {post.neighborhood}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Contact Me Header Trigger in Glass Form */}
        <button
          id={`btn-contact-quick-${post.id}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenContact(post);
          }}
          className="glass-button px-2.5 sm:px-3 py-1.5 rounded-full text-red-600 text-xs font-bold transition-colors flex items-center space-x-1 shrink-0 cursor-pointer"
          title="Contact poster"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Contact</span>
        </button>
      </div>

      {/* Image Gallery Showcase */}
      <div 
        className="relative w-full aspect-[16/10] bg-slate-900 overflow-hidden cursor-pointer select-none"
        onClick={() => onOpenDetail(post)}
      >
        <img
          src={post.images[currentImageIndex]}
          alt={post.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
          loading="lazy"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

        {/* Top Floating Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-1.5 min-w-0">
            {isFeaturedNow(post) && (
              <span className="featured-badge-glow text-[10px] font-black tracking-wider px-2 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white border border-amber-200 shadow-sm shrink-0">
                🔥 FEATURED
              </span>
            )}
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border shadow-sm glass-pill truncate ${getCategoryBadgeClass(post.category)}`}>
              {post.type}: {(post.categoryLabel || post.category).toUpperCase()}
            </span>
          </div>

          <span className="text-xs font-bold text-white bg-slate-950/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20 shadow-sm flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
            <span>{post.availability}</span>
          </span>
        </div>

        {/* Bottom Floating Price Tag inside Image in Glass Form */}
        <div className="absolute bottom-3 left-3 pointer-events-none">
          <div className="glass-panel px-3 py-1.5 rounded-xl shadow-md border border-white/70 flex items-baseline space-x-1">
            <span className="text-lg font-black text-slate-950 tracking-tight">{formatPrice(post.price)}</span>
            <span className="text-xs font-medium text-slate-600">{post.pricePeriod}</span>
          </div>
        </div>

        {/* Image Controls (if multiple) in Glass Form */}
        {post.images.length > 1 && (
          <>
            <button
              id={`btn-prev-img-${post.id}`}
              type="button"
              onClick={prevImage}
              aria-label="Previous image"
              className="glass-button absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-slate-800 flex items-center justify-center shadow-md opacity-85 hover:opacity-100 transition-opacity"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              id={`btn-next-img-${post.id}`}
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className="glass-button absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-slate-800 flex items-center justify-center shadow-md opacity-85 hover:opacity-100 transition-opacity"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Dots */}
            <div className="absolute bottom-3 right-3 flex items-center space-x-1.5 bg-black/40 backdrop-blur-xs px-2 py-1 rounded-full pointer-events-none">
              {post.images.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${
                    idx === currentImageIndex ? 'bg-white w-3' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div onClick={() => onOpenDetail(post)} className="cursor-pointer">
          {/* Poster's Optional Affiliate Commission Badge - Clearly shown on feed */}
          {post.affiliateCommission && (
            <div className="mb-2.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/60 flex items-center justify-between shadow-2xs">
              <div className="flex items-center space-x-1.5 text-xs font-black text-amber-900 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="font-bold text-amber-800 shrink-0">Affiliate Commission:</span>
                <span className="text-emerald-700 font-black truncate">{post.affiliateCommission}</span>
              </div>
              <span className="text-[10px] font-black uppercase text-amber-900 bg-amber-200/90 px-2 py-0.5 rounded-md shrink-0 ml-1">
                Earn Bounty
              </span>
            </div>
          )}

          {/* Post Title in Sleek Red */}
          <h3 className="text-lg font-extrabold text-red-600 hover:text-red-700 transition-colors tracking-tight leading-snug line-clamp-2">
            {post.title}
          </h3>

          {/* Location details */}
          <div className="flex items-center space-x-1.5 text-xs text-slate-500 mt-1 font-medium">
            <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
            <span className="truncate">{post.location}</span>
          </div>

          {/* Description */}
          <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
            {isExpandedDesc ? post.description : `${post.description.slice(0, 130)}...`}
            {post.description.length > 130 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpandedDesc(!isExpandedDesc);
                }}
                className="ml-1 text-red-600 font-bold hover:underline"
              >
                {isExpandedDesc ? 'Show less' : 'Read more'}
              </button>
            )}
          </p>

          {/* Feature Chips in Glass Form */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {post.features.slice(0, 4).map((feature, i) => (
              <span
                key={i}
                className="text-[11px] font-medium glass-pill text-slate-700 px-2 py-0.5 rounded-lg border border-white/80"
              >
                {feature}
              </span>
            ))}
          </div>
        </div>

        {/* Sleek Action Bar: Like, Share & Contact Me in Glass Form */}
        <div className="mt-5 pt-3.5 border-t border-white/60 flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
            {/* Like Button — just tells the poster someone liked it; nothing is saved here */}
            <button
              id={`btn-like-${post.id}`}
              type="button"
              onClick={handleLikeClick}
              className={`glass-button flex items-center space-x-1 sm:space-x-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                hasLiked || likeAnimating
                  ? '!bg-red-500/15 !text-red-600 !border-red-400/40 shadow-xs'
                  : 'text-slate-600 hover:text-red-600'
              }`}
              title={hasLiked ? 'You liked this listing' : 'Like this listing'}
            >
              <Heart
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 ${
                  hasLiked || likeAnimating ? 'fill-red-600 text-red-600' : ''
                } ${likeAnimating ? 'scale-135' : 'scale-100'}`}
              />
              <span>{post.likesCount}</span>
            </button>

            {/* Bookmark Button — saves privately to your own Saved tab */}
            <button
              id={`btn-bookmark-${post.id}`}
              type="button"
              onClick={handleBookmarkClick}
              className={`glass-button flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl transition-all ${
                post.isBookmarked ? '!bg-amber-500/15 text-amber-600 !border-amber-400/40 shadow-xs' : 'text-slate-600 hover:text-amber-600'
              }`}
              title={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
            >
              <Bookmark className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${post.isBookmarked ? 'fill-amber-500 text-amber-600' : ''}`} />
            </button>

            {/* Sleek Share Button in Glass Form */}
            <button
              id={`btn-share-post-${post.id}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenShare(post);
              }}
              className="glass-button flex items-center space-x-1 sm:space-x-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 transition-all cursor-pointer"
              title="Share listing and copy link"
            >
              <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 hover:text-red-600 transition-colors" />
              <span className="hidden xs:inline">Share</span>
            </button>
          </div>

          {/* Primary "Contact Me" Popout Trigger in Glass Form */}
          <button
            id={`btn-contact-me-${post.id}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenContact(post);
            }}
            className="glass-button-primary inline-flex items-center justify-center space-x-1 sm:space-x-1.5 px-3 sm:px-4 py-2 rounded-xl text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Contact Me</span>
          </button>
        </div>
      </div>
    </article>
  );
};
