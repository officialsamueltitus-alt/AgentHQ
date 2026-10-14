import { isFeaturedNow } from '../lib/api';
import { CommissionBanner } from './CommissionBanner';
import React, { useState, useRef, useEffect } from 'react';
import { 
  X as CloseIcon, 
  Heart, 
  Bookmark, 
  Share2, 
  MessageCircle, 
  MapPin, 
  CheckCircle, 
  ShieldCheck, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Sparkles, 
  Calendar, 
  Check, 
  Users,
  ShoppingBag,
  DollarSign,
  Crown,
  Award,
  Trash2,
  Pencil,
  AlertTriangle,
  Maximize2
} from 'lucide-react';
import { ListingPost, PosterProfile } from '../types';
import { useCurrency } from '../utils/currency';
import { TIER_DEFINITIONS } from '../utils/tierSystem';
import { ContactMeModal } from './ContactMeModal';
import { ShareModal } from './ShareModal';
import { BuyBookingModal } from './BuyBookingModal';
import { HivePayModal } from './hive/HivePayModal';
import { NgnPayModal } from './NgnPayModal';
import { PayChooser } from './PayChooser';
import { ChainRecordPanel } from './hive/ChainRecordPanel';
import { HiveMark } from './hive/HiveMark';

interface PostDetailModalProps {
  post: ListingPost | null;
  isOpen: boolean;
  onClose: () => void;
  onLikeToggle: (postId: string) => void;
  hasLiked?: boolean;
  onBookmarkToggle?: (postId: string) => void;
  onOpenContact: (post: ListingPost) => void;
  onOpenShare: (post: ListingPost) => void;
  onOpenProfile?: (poster: PosterProfile) => void;
  currentUser?: PosterProfile;
  activeReferral?: { code: string; name: string; userId?: string } | null;
  onBuyListing?: (
    post: ListingPost,
    referrer: { code: string; name: string; userId?: string } | undefined,
    booking: { name: string; phone: string; email: string; date: string; timeSlot: string; bookingType: string; notes: string }
  ) => Promise<{ ok: boolean; reference?: string; error?: string }>;
  onDeletePost?: (postId: string) => void;
  onEditPost?: (post: ListingPost) => void;
  // Owner only: opens the Featured Boost checkout for this listing.
  onBoostPost?: (post: ListingPost) => void;
  isGuest?: boolean;
  onRequireAuth?: () => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post,
  isOpen,
  onClose,
  onLikeToggle,
  hasLiked,
  onBookmarkToggle,
  onOpenContact,
  onOpenShare,
  onOpenProfile,
  currentUser,
  activeReferral,
  onBuyListing,
  onDeletePost,
  onEditPost,
  onBoostPost,
  isGuest,
  onRequireAuth,
}) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [purchased, setPurchased] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
  const [isHivePayOpen, setIsHivePayOpen] = useState(false);
  const [isNgnPayOpen, setIsNgnPayOpen] = useState(false);
  const [isChooserOpen, setIsChooserOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const modalBodyRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  // Scrolling the details folds the photo into a small thumbnail docked at the top-right;
  // scrolling back to the top (or tapping the thumbnail) restores it.
  const [heroFolded, setHeroFolded] = useState(false);
  const { formatPrice, describePrice } = useCurrency();
  const isOwner = !!currentUser && currentUser.id === post?.poster.id;

  useEffect(() => {
    if (isOpen) {
      setActiveImageIndex(0);
      setIsContactOpen(false);
      setIsShareOpen(false);
      setIsBuyModalOpen(false);
      setIsHivePayOpen(false);
      setIsDeleteConfirmOpen(false);
      setIsLightboxOpen(false);
      setHeroFolded(false);
      if (modalBodyRef.current) {
        modalBodyRef.current.scrollTop = 0;
      }
      const backdrop = document.getElementById('post-detail-modal-backdrop');
      if (backdrop) backdrop.scrollTop = 0;
    }
  }, [isOpen, post?.id]);

  // Folding grows the details panel, which can clamp its scroll position back to 0. Ignore
  // that for the length of the fold animation so it isn't mistaken for scrolling back up.
  const foldedAtRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const handleBodyScroll = () => {
    const body = modalBodyRef.current;
    if (!body) return;
    const top = body.scrollTop;
    if (!heroFolded) {
      if (top > 24) {
        foldedAtRef.current = Date.now();
        setHeroFolded(true);
      }
    } else if (top <= 2 && Date.now() - foldedAtRef.current > 450) {
      setHeroFolded(false);
    }
  };

  // When the details fit without scrolling once the photo is folded, there's no scroll to
  // return to the top with, so an upward wheel or a downward swipe at the top unfolds it.
  const atTopAndSettled = () =>
    heroFolded && (modalBodyRef.current?.scrollTop || 0) <= 2 && Date.now() - foldedAtRef.current > 450;
  const handleBodyWheel = (e: React.WheelEvent) => {
    if (e.deltaY < 0 && atTopAndSettled()) setHeroFolded(false);
  };
  const handleBodyTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };
  const handleBodyTouchMove = (e: React.TouchEvent) => {
    const start = touchStartYRef.current;
    const y = e.touches[0]?.clientY;
    if (start != null && y != null && y - start > 36 && atTopAndSettled()) {
      touchStartYRef.current = null;
      setHeroFolded(false);
    }
  };

  const unfoldHero = () => {
    // Jump (not smooth-scroll) to the top: a smooth scroll fires scroll events on the way
    // up that would fold the photo again.
    if (modalBodyRef.current) modalBodyRef.current.scrollTop = 0;
    setHeroFolded(false);
  };

  if (!isOpen || !post) return null;

  return (
    <div 
      id="post-detail-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        id="post-detail-card"
        className="w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl glass-panel sm:rounded-3xl shadow-2xl border border-white/70 overflow-hidden my-auto max-h-[94dvh] flex flex-col animate-in zoom-in-95 duration-250 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Delete Confirmation Overlay */}
        {isDeleteConfirmOpen && (
          <div className="absolute inset-0 z-20 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-5">
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-5 sm:p-6 space-y-4">
              <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">Delete this listing?</h4>
                <p className="text-xs text-slate-500 mt-1">
                  This will permanently remove "{post.title}" from the marketplace. This can't be undone.
                </p>
              </div>
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeletePost?.(post.id);
                    setIsDeleteConfirmOpen(false);
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-black cursor-pointer transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Folded photo: a slim bar with the title and a tiny thumbnail docked on the right */}
        <div
          id="detail-folded-bar"
          aria-hidden={!heroFolded}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${heroFolded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex items-center gap-3 px-4 sm:px-5 py-2.5 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-slate-950 truncate">{post.title}</p>
                <p className="text-xs font-bold text-slate-500 truncate">
                  {describePrice(post.price).text} {post.pricePeriod}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                tabIndex={heroFolded ? 0 : -1}
                className="w-9 h-9 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <CloseIcon className="w-4.5 h-4.5" />
              </button>
              <button
                id="btn-unfold-photo"
                type="button"
                onClick={unfoldHero}
                aria-label="Show photo"
                title="Show photo"
                tabIndex={heroFolded ? 0 : -1}
                className="relative w-16 h-12 sm:w-20 sm:h-14 shrink-0 rounded-xl overflow-hidden ring-2 ring-white shadow-lg cursor-pointer active:scale-95 transition-transform"
              >
                <img src={post.images[activeImageIndex]} alt="" className="w-full h-full object-cover" />
                <span className="absolute inset-0 bg-black/15" />
                <Maximize2 className="absolute bottom-1 right-1 w-3 h-3 text-white drop-shadow" />
              </button>
            </div>
          </div>
        </div>

        {/* Full-size photo (folds away while the details are scrolled) */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${heroFolded ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}
        >
        <div ref={heroRef} id="detail-hero" className="relative min-h-0 overflow-hidden">
          <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] bg-black">
            <img
              src={post.images[activeImageIndex]}
              alt={post.title}
              onClick={() => setIsLightboxOpen(true)}
              className="w-full h-full object-cover cursor-zoom-in"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

            {/* Expand Hint */}
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              aria-label="Expand image"
              title="View full image"
              className="absolute bottom-4 right-4 z-10 w-9 h-9 rounded-full glass-button !bg-black/50 hover:!bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/20 cursor-zoom-in"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            {/* Close Button */}
            <button
              id="btn-close-detail-modal"
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full glass-button !bg-black/50 hover:!bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/20 cursor-pointer"
            >
              <CloseIcon className="w-5 h-5" />
            </button>

            {/* Badges */}
            <div className="absolute top-4 left-4 flex items-center space-x-2">
              {isFeaturedNow(post) && (
                <span className="featured-badge-glow text-[10px] font-black tracking-wider px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-md">
                  🔥 FEATURED
                </span>
              )}
              <span className="glass-button-primary text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                {post.type}
              </span>
              <span className="glass-pill text-slate-900 text-xs font-bold px-3 py-1 rounded-full shadow-md border border-white/60">
                {post.availability}
              </span>
            </div>

            {/* Image Navigation Controls */}
            {post.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImageIndex((prev) => (prev - 1 + post.images.length) % post.images.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full glass-button !bg-black/50 hover:!bg-black/80 text-white flex items-center justify-center transition-colors border border-white/20 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIndex((prev) => (prev + 1) % post.images.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full glass-button !bg-black/50 hover:!bg-black/80 text-white flex items-center justify-center transition-colors border border-white/20 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Bottom Title on Image */}
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl sm:text-3xl font-black">{describePrice(post.price).text}</span>
                <span className="text-sm font-medium text-slate-200">{post.pricePeriod}</span>
                {describePrice(post.price).original && (
                  <span className="text-xs font-bold text-slate-200">(listed at {describePrice(post.price).original})</span>
                )}
              </div>
            </div>
          </div>

          {/* Thumbnail Strip */}
          {post.images.length > 1 && (
            <div className="flex space-x-2 p-3 bg-black/40 backdrop-blur-md overflow-x-auto border-t border-b border-white/10">
              {post.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImageIndex(i)}
                  className={`w-14 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    activeImageIndex === i ? 'border-brand-500 scale-105 shadow-sm' : 'border-white/20 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`thumb-${i}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        </div>

        {/* Scrollable Body Content */}
        <div
          ref={modalBodyRef}
          onScroll={handleBodyScroll}
          onWheel={handleBodyWheel}
          onTouchStart={handleBodyTouchStart}
          onTouchMove={handleBodyTouchMove}
          className="p-5 sm:p-6 overflow-y-auto overscroll-contain space-y-6 flex-1">
          {/* Your listing: edit, boost or delete it */}
          {isOwner && (onEditPost || onBoostPost || onDeletePost) && (
            <div id="owner-listing-actions" className="flex flex-wrap items-center gap-2 -mt-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 mr-1">Your listing</span>
              {onEditPost && (
                <button
                  id="btn-edit-listing"
                  type="button"
                  onClick={() => onEditPost(post)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
              {onBoostPost && (
                <button
                  type="button"
                  onClick={() => onBoostPost(post)}
                  title={isFeaturedNow(post) ? 'Extend Featured Boost' : 'Boost this listing'}
                  className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-black cursor-pointer transition-colors"
                >
                  🔥 {isFeaturedNow(post) ? 'Extend boost' : 'Boost'}
                </button>
              )}
              {onDeletePost && (
                <button
                  id="btn-delete-listing"
                  type="button"
                  onClick={() => setIsDeleteConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-black cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          )}

          {/* Main Title & Address */}
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight leading-tight">
              {post.title}
            </h2>
            <div className="flex items-center space-x-2 text-sm text-slate-500 mt-2">
              <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
              <span>{post.location}</span>
              <span>•</span>
              <span className="font-semibold text-slate-700">{post.neighborhood}</span>
            </div>
          </div>

          {/* Poster Card with Contact Me Trigger & Profile View */}
          <div className="p-4 rounded-2xl glass-panel-subtle border border-white/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div 
                onClick={() => onOpenProfile?.(post.poster)}
                className="relative cursor-pointer group/avatar shrink-0"
                title={`View ${post.poster.name}'s Profile`}
              >
                <img
                  src={post.poster.avatar}
                  alt={post.poster.name}
                  className="w-13 h-13 rounded-full object-cover ring-2 ring-brand-500 shadow-sm group-hover/avatar:ring-brand-600 active:scale-95 transition-all"
                />
                {post.poster.verified && (
                  <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-xs">
                    <CheckCircle className="w-4 h-4 text-brand-600 fill-brand-600 text-white" />
                  </div>
                )}
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h4 
                    onClick={() => onOpenProfile?.(post.poster)}
                    className="font-bold text-slate-950 hover:text-brand-600 cursor-pointer transition-colors"
                  >
                    {post.poster.name}
                  </h4>
                  {post.poster.verified && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/90 px-1.5 py-0.5 rounded border border-emerald-300/50">
                      ✔ Verified Agent
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">{post.poster.headline}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                  <span 
                    onClick={() => onOpenProfile?.(post.poster)}
                    className="text-amber-600 font-bold cursor-pointer hover:underline"
                  >
                    ★ {post.poster.rating.toFixed(1)} ({post.poster.reviewCount} reviews)
                  </span>
                  <span>•</span>
                  {(() => {
                    const posterTierDef = TIER_DEFINITIONS[(post.poster.tier ?? 0) as 0 | 1 | 2] || TIER_DEFINITIONS[0];
                    return (
                      <span 
                        onClick={() => onOpenProfile?.(post.poster)}
                        className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                          post.poster.tier === 2
                            ? 'text-amber-800 bg-amber-50 border border-amber-300 hover:bg-amber-100'
                            : post.poster.tier === 1
                            ? 'text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100'
                            : 'text-slate-700 bg-slate-100 border border-slate-200 hover:bg-slate-200'
                        }`}
                        title={`Role: ${posterTierDef.title}`}
                      >
                        <Award className="w-3 h-3 text-current" />
                        <span>{posterTierDef.title}</span>
                      </span>
                    );
                  })()}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                id={`btn-detail-order-now-${post.id}`}
                type="button"
                onClick={() => { if (isGuest) { onRequireAuth?.(); return; } if (isOwner) { setIsBuyModalOpen(true); return; } setIsChooserOpen(true); }}
                className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-black shadow-md transition-all active:scale-97 cursor-pointer backdrop-blur-md border border-emerald-400/40"
                title="Purchase or book this listing directly"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Buy / Book Now</span>
              </button>

              <button
                id={`btn-detail-contact-me-${post.id}`}
                type="button"
                onClick={() => { if (isGuest) { onRequireAuth?.(); return; } setIsContactOpen(true); }}
                className="glass-button-primary inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-black shadow-md transition-all active:scale-97 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Contact</span>
              </button>
            </div>
          </div>

          {/* Pay securely: naira (Paystack) or Hive, always into AgentsHQ escrow */}
          {!isOwner && (post.poster.acceptsNgn || post.poster.acceptsHive) && (
            <div id="pay-options" className="rounded-[22px] p-1.5 bg-[#e11d2e] grid grid-cols-2 gap-1.5">
              <button
                id="btn-pay-with-ngn"
                type="button"
                disabled={!post.poster.acceptsNgn}
                onClick={() => { if (isGuest) { onRequireAuth?.(); return; } setIsNgnPayOpen(true); }}
                className="group flex items-center gap-2.5 p-3 rounded-[18px] bg-[#ffe4e6] text-[#e11d2e] text-left cursor-pointer hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="w-9 h-9 rounded-xl bg-[#e11d2e] text-[#ffe4e6] flex items-center justify-center shrink-0 font-black transition-transform group-hover:-rotate-6">₦</span>
                <span className="min-w-0">
                  <span className="block text-sm font-black">Pay with NGN</span>
                  <span className="block text-[10px] opacity-70 truncate">{post.poster.acceptsNgn ? 'Card · transfer · USSD' : 'Not available'}</span>
                </span>
              </button>
              <button
                id="btn-pay-with-hive"
                type="button"
                disabled={!post.poster.acceptsHive}
                onClick={() => { if (isGuest) { onRequireAuth?.(); return; } setIsHivePayOpen(true); }}
                className="group flex items-center gap-2.5 p-3 rounded-[18px] bg-white/10 text-white text-left cursor-pointer hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 transition-transform group-hover:-rotate-6">
                  <HiveMark className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-black">Pay with Hive</span>
                  <span className="block text-[10px] text-white/70 truncate">{post.poster.acceptsHive ? 'HBD or HIVE' : 'Not available'}</span>
                </span>
              </button>
              <p className="col-span-2 px-2 pb-1 pt-0.5 text-[10px] text-white/70 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#ffe4e6] shrink-0" /> You pay AgentsHQ Escrow, never the seller directly. Released after you confirm delivery.
              </p>
            </div>
          )}

          {/* On-chain registry record */}
          <ChainRecordPanel post={post} />

          {/* Optional Affiliate Commission Announcement */}
          <CommissionBanner post={post} variant="detail" />

          {/* Description */}
          <div>
            <h3 className="text-sm font-bold text-brand-600 uppercase tracking-wider mb-2">
              About this Listing
            </h3>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {post.description}
            </p>
          </div>

          {/* Key Features & Amenities */}
          <div>
            <h3 className="text-sm font-bold text-brand-600 uppercase tracking-wider mb-2.5">
              Features & Amenities
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {post.features.map((feature, i) => (
                <div
                  key={i}
                  className="flex items-center space-x-2.5 p-2.5 rounded-xl glass-card border border-white/60 text-xs font-semibold text-slate-800"
                >
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Active Referral Credit Banner */}
          {activeReferral && (
            <div className="p-3.5 rounded-2xl glass-panel-subtle border border-emerald-300/80 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-2 text-emerald-900 font-medium">
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Referred by <strong>{activeReferral.name}</strong> (Code: <code className="font-bold text-emerald-700">{activeReferral.code}</code>).
                  Purchasing records an Affiliate Sale for them!
                </span>
              </div>
              <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-200/80 px-2 py-0.5 rounded shrink-0">
                Affiliate Tagged
              </span>
            </div>
          )}

          {/* Purchased Success Banner */}
          {purchased && (
            <div className="p-3.5 rounded-2xl bg-emerald-600 text-white flex items-center justify-between text-xs animate-in zoom-in-95">
              <div className="flex items-center space-x-2">
                <Check className="w-5 h-5 text-emerald-200" />
                <div>
                  <strong className="block font-black">Order Placed & Affiliate Recorded!</strong>
                  <span>{post.poster.name} has been notified that {activeReferral ? activeReferral.name : 'a partner agent'} referred you.</span>
                </div>
              </div>
            </div>
          )}

          {/* Trust Guarantee Box */}
          <div className="p-3.5 rounded-2xl glass-card border border-white/60 flex items-center space-x-3 text-xs text-slate-600">
            <ShieldCheck className="w-6 h-6 text-brand-600 shrink-0" />
            <div>
              <span className="font-bold text-slate-900 block">Stay safe</span>
              Pay only through AgentsHQ checkout (NGN or Hive): your money is held in escrow until you confirm delivery.
              Never send money straight to a seller's bank account or wallet.
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 sm:p-5 glass-panel-subtle border-t border-white/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => onLikeToggle(post.id)}
              className={`flex-1 sm:flex-none flex items-center justify-center space-x-1.5 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                hasLiked
                  ? 'glass-pill !text-brand-600 !border-brand-300'
                  : 'glass-button text-slate-700 hover:text-brand-600'
              }`}
              title={hasLiked ? 'You liked this listing' : 'Like this listing'}
            >
              <Heart className={`w-4 h-4 ${hasLiked ? 'fill-brand-600 text-brand-600' : ''}`} />
              <span>{post.likesCount}</span>
            </button>

            <button
              type="button"
              onClick={() => onBookmarkToggle?.(post.id)}
              className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all cursor-pointer ${
                post.isBookmarked
                  ? 'glass-pill text-amber-600 border border-amber-300'
                  : 'glass-button text-slate-700 hover:text-amber-600'
              }`}
              title={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
            >
              <Bookmark className={`w-4 h-4 ${post.isBookmarked ? 'fill-amber-500 text-amber-600' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="glass-button flex-1 sm:flex-none flex items-center justify-center space-x-1.5 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 transition-all cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Link</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => { if (isGuest) { onRequireAuth?.(); return; } if (isOwner) { setIsBuyModalOpen(true); return; } setIsChooserOpen(true); }}
              className="flex-1 sm:flex-none flex items-center justify-center space-x-1.5 px-3 sm:px-4 py-2.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-black shadow-md transition-all active:scale-97 cursor-pointer whitespace-nowrap backdrop-blur-md border border-emerald-400/40"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Buy / Book Now</span>
            </button>

            <button
              type="button"
              onClick={() => { if (isGuest) { onRequireAuth?.(); return; } setIsContactOpen(true); }}
              className="glass-button-primary flex-1 sm:flex-none flex items-center justify-center space-x-2 px-3 sm:px-5 py-2.5 rounded-xl text-white text-xs font-black shadow-md transition-all active:scale-97 cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Contact Me</span>
            </button>
          </div>
        </div>
      </div>

      {/* Popups triggered directly from this product full page */}
      {isShareOpen && (
        <ShareModal
          post={post}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
          currentUser={currentUser}
          zIndex="z-[80]"
        />
      )}

      {isContactOpen && (
        <ContactMeModal
          poster={post.poster}
          isOpen={isContactOpen}
          onClose={() => setIsContactOpen(false)}
          postTitle={post.title}
          zIndex="z-[80]"
        />
      )}

      {isHivePayOpen && <HivePayModal post={post} onClose={() => setIsHivePayOpen(false)} />}
      {isNgnPayOpen && <NgnPayModal post={post} onClose={() => setIsNgnPayOpen(false)} />}
      {isChooserOpen && (
        <PayChooser
          post={post}
          onClose={() => setIsChooserOpen(false)}
          onPayNgn={() => {
            setIsChooserOpen(false);
            setIsNgnPayOpen(true);
          }}
          onPayHive={() => {
            setIsChooserOpen(false);
            setIsHivePayOpen(true);
          }}
          onBook={() => {
            setIsChooserOpen(false);
            setIsBuyModalOpen(true);
          }}
        />
      )}

      {isBuyModalOpen && (
        <BuyBookingModal
          post={post}
          isOpen={isBuyModalOpen}
          onClose={() => setIsBuyModalOpen(false)}
          currentUser={currentUser}
          onConfirmBooking={async (bookingData) => {
            if (!onBuyListing) return { ok: false, error: 'Booking is unavailable right now.' };
            const result = await onBuyListing(post, activeReferral || undefined, bookingData);
            if (result.ok) setPurchased(true);
            return result;
          }}
        />
      )}

      {/* Fullscreen Image Lightbox — scrollable so a tall image on desktop can be
          scrolled through in full instead of being pinned/cropped in one fixed spot */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-[95] bg-black/95 overflow-y-auto cursor-zoom-out animate-in fade-in duration-150"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsLightboxOpen(false);
            }}
            aria-label="Close full image"
            className="fixed top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/20 cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>

          {post.images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex((prev) => (prev - 1 + post.images.length) % post.images.length);
                }}
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/20 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex((prev) => (prev + 1) % post.images.length);
                }}
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/20 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* min-h-full lets the image grow beyond the viewport and scroll naturally,
              instead of being force-fit and cropped into a fixed-height box */}
          <div className="min-h-full w-full flex items-center justify-center p-4 sm:p-10">
            <img
              src={post.images[activeImageIndex]}
              alt={post.title}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full sm:max-w-[90vw] w-auto h-auto object-contain cursor-default select-none"
            />
          </div>
        </div>
      )}
    </div>
  );
};
