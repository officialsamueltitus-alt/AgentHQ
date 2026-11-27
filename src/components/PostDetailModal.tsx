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
  Check,
  Users,
  ShoppingBag,
  Award,
  Trash2,
  Pencil,
  AlertTriangle,
  Maximize2,
  Star,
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
  const { describePrice } = useCurrency();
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
  const swipeXRef = useRef<number | null>(null);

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

  const price = describePrice(post.price);
  const tierDef = TIER_DEFINITIONS[(post.poster.tier ?? 0) as 0 | 1 | 2] || TIER_DEFINITIONS[0];
  const place = [post.neighborhood, post.location].filter(Boolean).join(', ');
  const count = post.images.length;
  const go = (d: number) => setActiveImageIndex((prev) => (prev + d + count) % count);
  const openBuy = () => {
    if (isGuest) return onRequireAuth?.();
    if (isOwner) return setIsBuyModalOpen(true);
    setIsChooserOpen(true);
  };
  const openContact = () => {
    if (isGuest) return onRequireAuth?.();
    setIsContactOpen(true);
  };
  // Swipe left/right on the photo to move through the gallery.
  const onPhotoTouchStart = (e: React.TouchEvent) => {
    swipeXRef.current = e.touches[0]?.clientX ?? null;
  };
  const onPhotoTouchEnd = (e: React.TouchEvent) => {
    const start = swipeXRef.current;
    const x = e.changedTouches[0]?.clientX;
    swipeXRef.current = null;
    if (start == null || x == null || count < 2) return;
    if (Math.abs(x - start) > 40) go(x < start ? 1 : -1);
  };

  return (
    <div
      id="post-detail-modal-backdrop"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="post-detail-card"
        className="detail-sheet w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl rounded-t-[30px] sm:rounded-[32px] overflow-hidden mt-auto sm:my-auto max-h-[96dvh] sm:max-h-[94dvh] flex flex-col animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-4 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Delete confirmation */}
        {isDeleteConfirmOpen && (
          <div className="absolute inset-0 z-20 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-5">
            <div className="w-full max-w-sm bg-white rounded-[24px] shadow-2xl p-5 sm:p-6 space-y-4 rise-in">
              <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-semibold text-slate-900">Delete this listing?</h4>
                <p className="text-xs text-slate-500 mt-1">This will permanently remove "{post.title}" from the marketplace. This can't be undone.</p>
              </div>
              <div className="flex items-center gap-2.5 pt-1">
                <button type="button" onClick={() => setIsDeleteConfirmOpen(false)} className="flex-1 h-11 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer transition-colors">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeletePost?.(post.id);
                    setIsDeleteConfirmOpen(false);
                  }}
                  className="flex-1 h-11 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Phone grabber */}
        <span aria-hidden="true" className="sm:hidden absolute top-2 left-1/2 -translate-x-1/2 z-10 w-10 h-1 rounded-full bg-white/70 shadow" />

        {/* Folded photo: a slim bar with the title and a tiny thumbnail docked on the right */}
        <div
          id="detail-folded-bar"
          aria-hidden={!heroFolded}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${heroFolded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex items-center gap-3 px-4 sm:px-5 py-2.5 border-b border-[var(--hairline)] bg-white/90 backdrop-blur-md">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink)] truncate">{post.title}</p>
                <p className="text-xs font-semibold text-slate-500 truncate">
                  {price.text} {post.pricePeriod}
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

        {/* Photo gallery (folds away while the details are scrolled) */}
        <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${heroFolded ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}>
          <div ref={heroRef} id="detail-hero" className="relative min-h-0 overflow-hidden">
            <div className="p-2 sm:p-2.5 pb-0 sm:pb-0">
              <div
                className="relative w-full aspect-[4/3] sm:aspect-[16/9] rounded-[24px] overflow-hidden bg-slate-900 group/photo"
                onTouchStart={onPhotoTouchStart}
                onTouchEnd={onPhotoTouchEnd}
              >
                <img
                  key={activeImageIndex}
                  src={post.images[activeImageIndex]}
                  alt={post.title}
                  onClick={() => setIsLightboxOpen(true)}
                  className="detail-photo w-full h-full object-cover cursor-zoom-in"
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.25)_0%,transparent_28%,transparent_62%,rgba(0,0,0,0.45)_100%)] pointer-events-none" />

                {/* Top: what it is · close */}
                <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    {isFeaturedNow(post) && (
                      <span className="featured-badge-glow text-[10px] font-black tracking-wide px-2.5 h-7 inline-flex items-center rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white">
                        Featured
                      </span>
                    )}
                    <span className="card-chip h-7 px-2.5 inline-flex items-center rounded-full text-[11px] font-semibold">{post.type}</span>
                    {post.availability && (
                      <span className="card-chip h-7 px-2.5 inline-flex items-center gap-1.5 rounded-full text-[11px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                        {post.availability}
                      </span>
                    )}
                  </div>
                  <button
                    id="btn-close-detail-modal"
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="card-round shrink-0 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer hover:rotate-90 transition-transform duration-500"
                  >
                    <CloseIcon className="w-5 h-5" />
                  </button>
                </div>

                {count > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() => go(-1)}
                      className="card-round absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover/photo:opacity-100 [@media(hover:none)]:hidden transition-opacity"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => go(1)}
                      className="card-round absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover/photo:opacity-100 [@media(hover:none)]:hidden transition-opacity"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-[4.25rem] left-1/2 -translate-x-1/2 flex items-center gap-1 pointer-events-none">
                      {post.images.map((_, i) => (
                        <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === activeImageIndex ? 'bg-white w-5' : 'bg-white/55 w-1.5'}`} />
                      ))}
                    </div>
                  </>
                )}

                {/* Bottom: price · photo count · expand */}
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                  <span className="card-price inline-flex items-baseline gap-1.5 h-11 px-4 rounded-full max-w-[78%]">
                    <span className="text-[19px] font-bold tracking-[-0.03em] truncate leading-[2.75rem]">{price.text}</span>
                    {post.pricePeriod && <span className="text-[12px] font-semibold opacity-60 shrink-0">{post.pricePeriod}</span>}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    aria-label="Expand image"
                    title="View full image"
                    className="card-round shrink-0 h-10 pl-3 pr-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold cursor-zoom-in"
                  >
                    <Maximize2 className="w-4 h-4" />
                    {count > 1 ? `${activeImageIndex + 1}/${count}` : 'View'}
                  </button>
                </div>
              </div>
            </div>

            {/* Thumbnails */}
            {count > 1 && (
              <div className="flex gap-2 px-2.5 sm:px-3 pt-2.5 overflow-x-auto no-scrollbar">
                {post.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImageIndex(i)}
                    aria-label={`Photo ${i + 1}`}
                    className={`w-16 h-12 rounded-xl overflow-hidden shrink-0 cursor-pointer transition-all duration-300 ${
                      activeImageIndex === i ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white' : 'opacity-55 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Scrollable details */}
        <div
          ref={modalBodyRef}
          onScroll={handleBodyScroll}
          onWheel={handleBodyWheel}
          onTouchStart={handleBodyTouchStart}
          onTouchMove={handleBodyTouchMove}
          className="px-4 sm:px-7 pt-5 pb-6 overflow-y-auto overscroll-contain space-y-6 flex-1"
        >
          {/* Your listing: edit, boost or delete it */}
          {isOwner && (onEditPost || onBoostPost || onDeletePost) && (
            <div id="owner-listing-actions" className="flex flex-wrap items-center gap-2 -mt-1">
              <span className="text-[12px] font-semibold text-slate-500 mr-1">Your listing</span>
              {onEditPost && (
                <button
                  id="btn-edit-listing"
                  type="button"
                  onClick={() => onEditPost(post)}
                  className="btn-ink inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-semibold cursor-pointer"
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
                  className="inline-flex items-center gap-1 h-9 px-4 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  🔥 {isFeaturedNow(post) ? 'Extend boost' : 'Boost'}
                </button>
              )}
              {onDeletePost && (
                <button
                  id="btn-delete-listing"
                  type="button"
                  onClick={() => setIsDeleteConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-red-50 hover:bg-red-100 text-red-700 ring-1 ring-red-200 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          )}

          {/* Title, place and price */}
          <div className="rise-in">
            <h2 className="font-display text-[28px] sm:text-[38px] text-[var(--ink)] break-words">{post.title}</h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-[13.5px] text-slate-500">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
                <span className="truncate">{place}</span>
              </span>
              <span className="w-1 h-1 rounded-full bg-slate-300" />
              <span className="font-semibold text-slate-800">
                {price.text}
                {post.pricePeriod && <span className="font-normal text-slate-500"> {post.pricePeriod}</span>}
              </span>
              {price.original && <span className="text-slate-400">(listed at {price.original})</span>}
            </div>
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="mt-3 h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 bg-white ring-1 ring-[var(--hairline)] text-[12.5px] font-semibold text-slate-700 hover:text-slate-950 hover:-translate-y-px cursor-pointer transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share link
            </button>
          </div>

          {/* Seller */}
          <div className="rise-in [animation-delay:80ms] p-3.5 sm:p-4 rounded-[22px] bg-white ring-1 ring-[var(--hairline)] flex items-center gap-3.5">
            <button type="button" onClick={() => onOpenProfile?.(post.poster)} className="relative shrink-0 cursor-pointer" title={`View ${post.poster.name}'s profile`}>
              <img src={post.poster.avatar} alt={post.poster.name} className="w-12 h-12 rounded-full object-cover ring-2 ring-white shadow-md" />
              {post.poster.verified && (
                <span className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full">
                  <CheckCircle className="w-4 h-4 text-[var(--brand)] fill-[var(--brand)] stroke-white" />
                </span>
              )}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={() => onOpenProfile?.(post.poster)} className="font-semibold text-[15px] text-[var(--ink)] hover:underline cursor-pointer truncate max-w-full text-left">
                  {post.poster.name}
                </button>
                {post.poster.verified && <span className="text-[10.5px] font-semibold text-brand-700 bg-brand-500/10 px-2 py-0.5 rounded-full">Verified</span>}
              </div>
              {post.poster.headline && <p className="text-xs text-slate-500 truncate">{post.poster.headline}</p>}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-slate-500 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {post.poster.rating.toFixed(1)} ({post.poster.reviewCount} reviews)
                </span>
                <span className="inline-flex items-center gap-1" title={`Role: ${tierDef.title}`}>
                  <Award className="w-3 h-3" />
                  {tierDef.title}
                </span>
              </div>
            </div>
            <button
              id={`btn-detail-contact-me-${post.id}`}
              type="button"
              onClick={openContact}
              aria-label="Message the seller"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 h-10 w-10 sm:w-auto sm:px-4 rounded-full bg-slate-900/[0.05] hover:bg-slate-900/[0.09] text-slate-800 text-[13px] font-semibold cursor-pointer transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Message</span>
            </button>
          </div>

          {/* Pay securely: naira (Paystack) or Hive, always into AgentsHQ escrow */}
          {!isOwner && (post.poster.acceptsNgn || post.poster.acceptsHive) && (
            <div id="pay-options" className="rise-in [animation-delay:140ms] rounded-[24px] p-1.5 bg-brand-500/[0.07] ring-1 ring-brand-500/15">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  id="btn-pay-with-ngn"
                  type="button"
                  disabled={!post.poster.acceptsNgn}
                  onClick={() => {
                    if (isGuest) return onRequireAuth?.();
                    setIsNgnPayOpen(true);
                  }}
                  className="pay-tile group flex items-center gap-2.5 p-3 rounded-[19px] bg-white text-left cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-18px_rgba(15,23,42,0.5)] transition-all disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  <span className="w-10 h-10 rounded-2xl bg-[#ffe4e6] text-[#e11d2e] flex items-center justify-center shrink-0 text-lg font-black transition-transform duration-500 group-hover:-rotate-6">₦</span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold text-[var(--ink)]">Pay with NGN</span>
                    <span className="block text-[10.5px] text-slate-500 truncate">{post.poster.acceptsNgn ? 'Card · transfer · USSD' : 'Not available'}</span>
                  </span>
                </button>
                <button
                  id="btn-pay-with-hive"
                  type="button"
                  disabled={!post.poster.acceptsHive}
                  onClick={() => {
                    if (isGuest) return onRequireAuth?.();
                    setIsHivePayOpen(true);
                  }}
                  className="group flex items-center gap-2.5 p-3 rounded-[19px] bg-[#e11d2e] text-white text-left cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-16px_rgba(225,29,46,0.8)] transition-all disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  <span className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:-rotate-6">
                    <HiveMark tone="black" className="w-5 h-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold">Pay with Hive</span>
                    <span className="block text-[10.5px] text-white/75 truncate">{post.poster.acceptsHive ? 'HBD or HIVE' : 'Not available'}</span>
                  </span>
                </button>
              </div>
              <p className="px-2.5 pt-2 pb-1 text-[11px] text-slate-600 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-600 shrink-0" /> You pay AgentsHQ Escrow, never the seller directly. Released after you confirm delivery.
              </p>
            </div>
          )}

          {/* On-chain registry record */}
          <ChainRecordPanel post={post} />

          {/* Referral commission */}
          <CommissionBanner post={post} variant="detail" />

          {/* Description */}
          {post.description && (
            <section data-reveal>
              <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--ink)] mb-2">About this listing</h3>
              <p className="text-[14.5px] sm:text-[15px] text-slate-600 leading-relaxed whitespace-pre-line">{post.description}</p>
            </section>
          )}

          {/* Features */}
          {post.features.length > 0 && (
            <section data-reveal>
              <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--ink)] mb-2.5">Features & amenities</h3>
              <div className="flex flex-wrap gap-2">
                {post.features.map((feature, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 h-9 pl-2 pr-3.5 rounded-full bg-white ring-1 ring-[var(--hairline)] text-[13px] font-medium text-slate-700">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/12 text-emerald-600 flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                    {feature}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Active referral credit */}
          {activeReferral && (
            <div className="p-3.5 rounded-[20px] bg-emerald-500/[0.07] ring-1 ring-emerald-500/25 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-900 font-medium">
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Referred by <strong>{activeReferral.name}</strong> (Code: <code className="font-bold text-emerald-700">{activeReferral.code}</code>). Purchasing records an Affiliate Sale for them!
                </span>
              </div>
              <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-500/15 px-2 py-0.5 rounded-full shrink-0">Affiliate tagged</span>
            </div>
          )}

          {/* Order placed */}
          {purchased && (
            <div className="p-3.5 rounded-[20px] bg-emerald-600 text-white flex items-center gap-2 text-xs rise-in">
              <Check className="w-5 h-5 text-emerald-200 shrink-0" />
              <div>
                <strong className="block font-semibold">Order placed & affiliate recorded!</strong>
                <span>
                  {post.poster.name} has been notified that {activeReferral ? activeReferral.name : 'a partner agent'} referred you.
                </span>
              </div>
            </div>
          )}

          {/* Stay safe */}
          <div className="p-4 rounded-[20px] bg-slate-900/[0.035] flex items-start gap-3 text-[12.5px] text-slate-600">
            <ShieldCheck className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900 block">Stay safe</span>
              Pay only through AgentsHQ checkout (NGN or Hive): your money is held in escrow until you confirm delivery. Never send money straight to a seller's bank account or wallet.
            </div>
          </div>
        </div>

        {/* Sticky action bar */}
        <div className="detail-actions px-3 sm:px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-[var(--hairline)] flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onLikeToggle(post.id)}
            aria-pressed={!!hasLiked}
            className={`h-11 shrink-0 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold transition-all cursor-pointer ring-1 ${
              hasLiked ? 'bg-[#e11d2e] text-white ring-[#e11d2e]' : 'bg-white text-slate-700 ring-[var(--hairline)] hover:text-brand-600'
            }`}
            title={hasLiked ? 'You liked this listing' : 'Like this listing'}
          >
            <Heart className={`w-4 h-4 ${hasLiked ? 'fill-current' : ''}`} />
            <span>{post.likesCount}</span>
          </button>
          <button
            type="button"
            onClick={() => onBookmarkToggle?.(post.id)}
            className={`w-11 h-11 shrink-0 rounded-full inline-flex items-center justify-center transition-all cursor-pointer ring-1 ${
              post.isBookmarked ? 'bg-[#ffe4e6] text-[#e11d2e] ring-[#fecdd3]' : 'bg-white text-slate-700 ring-[var(--hairline)] hover:text-brand-600'
            }`}
            title={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
            aria-label={post.isBookmarked ? 'Remove from Saved' : 'Save for later'}
          >
            <Bookmark className={`w-4 h-4 ${post.isBookmarked ? 'fill-current' : ''}`} />
          </button>
          <div className="flex-1" />
          <button
            type="button"
            onClick={openContact}
            className="hidden min-[360px]:inline-flex sm:hidden w-11 h-11 shrink-0 rounded-full items-center justify-center bg-slate-900/[0.06] text-slate-800 cursor-pointer"
            aria-label="Message the seller"
          >
            <MessageCircle className="w-4 h-4" />
          </button>
          <button
            id={`btn-detail-order-now-${post.id}`}
            type="button"
            onClick={openBuy}
            className="glass-button-primary shrink-0 h-11 pl-4 pr-5 rounded-full inline-flex items-center gap-2 text-white text-[13.5px] font-semibold cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
            title="Purchase or book this listing directly"
          >
            <ShoppingBag className="w-4 h-4" />
            Buy / Book Now
          </button>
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
