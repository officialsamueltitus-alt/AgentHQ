import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { categoryName } from '../data/categories';
import { HiveRecordCard } from './hive/HiveRecordCard';
import { 
  User, 
  MapPin, 
  MessageCircle, 
  CheckCircle, 
  Edit3, 
  Save, 
  Phone, 
  Mail, 
  Plus, 
  Layers, 
  Sparkles, 
  ExternalLink, 
  Heart, 
  Camera, 
  Star, 
  ArrowLeft, 
  Send, 
  Award, 
  Copy, 
  Check, 
  Share2, 
  Crown, 
  ShieldCheck, 
  Circle, 
  ShoppingBag, 
  DollarSign, 
  Bell, 
  Lock, 
  X as CloseIcon, 
  ArrowRight,
  TrendingUp,
  Shield,
  Trash2,
  Pencil,
  CheckCircle2
} from 'lucide-react';
import { PosterProfile, SocialLinks, ListingPost, UserReview, AppNotification } from '../types';
import { UserTierDashboard } from './UserTierDashboard';
import { TIER_DEFINITIONS } from '../utils/tierSystem';
import { useCurrency } from '../utils/currency';
import { VerifiedPricingModal } from './VerifiedPricingModal';
import { WalletSection } from './WalletSection';
import { Footer } from './Footer';
import { initialsAvatar } from '../lib/accountStorage';
import { LegalModal } from './LegalModal';
import { copyText } from '../lib/clipboard';

interface ProfileViewProps {
  user: PosterProfile;
  currentUser: PosterProfile;
  onUpdateUser: (updated: PosterProfile) => void;
  onOpenContact: (profile: PosterProfile) => void;
  userPosts: ListingPost[];
  onOpenPost: (post: ListingPost) => void;
  onDeletePost?: (postId: string) => void;
  onEditPost?: (post: ListingPost) => void;
  onOpenCreatePost: () => void;
  onSignOut?: () => void;
  onDeleteAccount?: () => Promise<{ ok: boolean; error?: string }>;
  onCancelVerification?: () => void;
  onBack?: () => void;
  onRateUser?: (userId: string, rating: number, comment: string, reviewerName: string, authorId?: string) => void;
  onDeleteReview?: (userId: string, reviewId: string) => void;
  notifications?: AppNotification[];
  // Called after the server confirms a Verified-tick payment.
  onActivateVerification?: (plan: 'monthly' | 'yearly') => void;
}

type SectionTab = 'role' | 'listings' | 'reviews' | 'contact' | 'wallet' | 'settings';

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  currentUser,
  onUpdateUser,
  onOpenContact,
  userPosts,
  onOpenPost,
  onDeletePost,
  onEditPost,
  onOpenCreatePost,
  onSignOut,
  onDeleteAccount,
  onCancelVerification,
  onBack,
  onRateUser,
  onDeleteReview,
  notifications = [],
  onActivateVerification,
}) => {
  const isOwner = user.id === currentUser.id;
  const hasReviewedAlready = (user.reviews || []).some((r) => r.authorId === currentUser.id);
  const { formatPrice } = useCurrency();

  const [isSectionsModalOpen, setIsSectionsModalOpen] = useState(false);
  const [deleteConfirmPostId, setDeleteConfirmPostId] = useState<string | null>(null);
  const [reviewDeleteConfirmId, setReviewDeleteConfirmId] = useState<string | null>(null);
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
  const [deleteAccountConfirmText, setDeleteAccountConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');
  const [isCancelVerificationOpen, setIsCancelVerificationOpen] = useState(false);
  const [activeSectionTab, setActiveSectionTab] = useState<SectionTab>(isOwner ? 'role' : 'listings');
  const [isVerifiedPricingOpen, setIsVerifiedPricingOpen] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy' | null>(null);
  const [formData, setFormData] = useState<PosterProfile>({ ...user });
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [copiedProfile, setCopiedProfile] = useState(false);

  // Review Form State
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [newRatingScore, setNewRatingScore] = useState<number>(5);
  const [hoverRatingScore, setHoverRatingScore] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState('');

  // File Inputs for Tap-to-Upload
  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  // User Tier & Role Info
  const userTier = (user.tier ?? 0) as 0 | 1 | 2;
  const tierDef = TIER_DEFINITIONS[userTier] || TIER_DEFINITIONS[0];

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [user.id]);

  useEffect(() => {
    setFormData({ ...user });
  }, [user]);

  const showToast = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => setFeedbackMessage(null), 3500);
  };

  const handleShareProfile = () => {
    const link = `${window.location.origin}${window.location.pathname}?profile=${encodeURIComponent(user.id)}`;
    copyText(link).then((ok) => {
      if (!ok) {
        window.prompt('Copy your profile link:', link);
        return;
      }
      setCopiedProfile(true);
      setTimeout(() => setCopiedProfile(false), 2500);
      showToast('Profile link copied to clipboard!');
    });
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const updatedUser: PosterProfile = {
        ...user,
        avatar: dataUrl,
      };
      setFormData((prev) => ({ ...prev, avatar: dataUrl }));
      onUpdateUser(updatedUser);
      showToast('Profile picture uploaded successfully!');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const updatedUser: PosterProfile = {
        ...user,
        coverImage: dataUrl,
      };
      setFormData((prev) => ({ ...prev, coverImage: dataUrl }));
      onUpdateUser(updatedUser);
      showToast('Cover image updated successfully!');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSocialChange = (channel: keyof SocialLinks, val: string) => {
    setFormData((prev) => ({
      ...prev,
      socials: {
        ...prev.socials,
        [channel]: val,
      },
    }));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser(formData);
    showToast('Profile details updated successfully!');
    setActiveSectionTab('role');
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast('Please enter review comments before submitting');
      return;
    }

    const alreadyReviewed = (user.reviews || []).some((r) => r.authorId === currentUser.id);
    if (alreadyReviewed) {
      showToast("You've already reviewed this profile — delete your existing review first to leave a new one.");
      return;
    }

    // Only tell the parent about the new review — App.tsx's onRateUser is the single
    // source of truth for updating ratings/reviews across posts, profiles, and tiers.
    // (Updating `user` directly here as well used to also overwrite the logged-in user's
    // own profile when reviewing someone else — removed.)
    onRateUser?.(user.id, newRatingScore, reviewComment.trim(), currentUser.name, currentUser.id);

    setReviewComment('');
    setShowRatingForm(false);
    showToast(`Your ${newRatingScore}-star review has been published!`);
  };

  // The server has already confirmed the payment and activated the tick; refresh.
  const handleActivateVerification = (plan: 'monthly' | 'yearly') => {
    onActivateVerification?.(plan);
    showToast(`🎉 Congratulations! Your Verified Credibility Tick is now active (${plan === 'yearly' ? 'Yearly - ₦5,520/yr (-8%)' : 'Monthly - ₦500/mo'}).`);
  };

  const openSectionModal = (tab: SectionTab) => {
    // Role, wallet, and settings are strictly private to the profile owner
    if (!isOwner && (tab === 'role' || tab === 'settings' || tab === 'wallet')) {
      setActiveSectionTab('listings');
    } else {
      setActiveSectionTab(tab);
    }
    setIsSectionsModalOpen(true);
  };

  return (
    <div id="profile-view-container" className="page-in space-y-6 w-full max-w-4xl mx-auto pb-20">
      {/* Hidden File Inputs for Profile Photo & Cover */}
      <input
        ref={avatarFileInputRef}
        type="file"
        accept="image/*"
        aria-label="Upload profile avatar"
        className="hidden"
        onChange={handleAvatarFileChange}
      />
      <input
        ref={coverFileInputRef}
        type="file"
        accept="image/*"
        aria-label="Upload cover image"
        className="hidden"
        onChange={handleCoverFileChange}
      />

      {/* Back button if navigating from a post or explore */}
      {onBack && (
        <div className="flex items-center justify-between px-1">
          <button
            id="btn-profile-back"
            type="button"
            onClick={onBack}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl glass-button text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-brand-600" />
            <span>Back</span>
          </button>
          <span className="text-[11px] font-bold text-slate-400">Profile View</span>
        </div>
      )}

      {/* Toast Feedback Alert */}
      {feedbackMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-600/90 backdrop-blur-md text-white text-xs font-bold flex items-center space-x-2 shadow-lg border border-emerald-400/40 animate-in fade-in duration-200">
          <CheckCircle className="w-4 h-4 text-emerald-200 shrink-0" />
          <span className="flex-1">{feedbackMessage}</span>
        </div>
      )}

      {/* MAIN PROFILE CARD */}
      <div className="rise-in profile-card rounded-[32px] p-2 overflow-hidden">
        {/* Cover photo */}
        <div
          onClick={() => {
            if (isOwner) coverFileInputRef.current?.click();
          }}
          className={`h-40 sm:h-56 relative rounded-[26px] bg-slate-900 overflow-hidden ${isOwner ? 'cursor-pointer group select-none' : ''}`}
          title={isOwner ? 'Tap to change cover photo' : undefined}
        >
          {user.coverImage ? (
            <img src={user.coverImage} alt={`${user.name} cover`} className="w-full h-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]" />
          ) : (
            <div className="w-full h-full bg-[radial-gradient(120%_140%_at_0%_0%,#ff4d5e_0%,#c8102e_45%,#3b0a14_100%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10 pointer-events-none" />

          <span className="card-chip absolute top-3 left-3 z-10 h-8 px-3 inline-flex items-center gap-1.5 rounded-full text-[11.5px] font-semibold">
            {userTier === 2 ? <Crown className="w-3.5 h-3.5 text-amber-500" /> : <Award className="w-3.5 h-3.5 text-brand-600" />}
            {tierDef.title}
          </span>

          {isOwner && (
            <span className="card-round absolute bottom-3 right-3 z-10 h-9 px-3.5 inline-flex items-center gap-1.5 rounded-full text-[12px] font-semibold transition-transform group-active:scale-95">
              <Camera className="w-3.5 h-3.5" />
              Change cover
            </span>
          )}
        </div>

        {/* Avatar, name and actions */}
        <div className="px-3 sm:px-5 pb-4 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-12 sm:-mt-14 gap-4">
            <div
              onClick={() => {
                if (isOwner) avatarFileInputRef.current?.click();
              }}
              className={`relative inline-block self-start ${isOwner ? 'cursor-pointer group/avatar' : ''}`}
              title={isOwner ? 'Tap to change profile avatar' : undefined}
            >
              <img
                src={user.avatar}
                alt={user.name}
                className="profile-avatar w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-[5px] shadow-[0_18px_40px_-18px_rgba(15,23,42,0.6)] bg-white transition-transform duration-500 group-hover/avatar:scale-[1.03]"
              />
              {user.verified && (
                <span className="absolute bottom-1 right-1 bg-white rounded-full p-0.5 shadow">
                  <CheckCircle className="w-5 h-5 text-[var(--brand)] fill-[var(--brand)] stroke-white" />
                </span>
              )}
              {isOwner && (
                <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center text-white transition-opacity">
                  <Camera className="w-5 h-5" />
                  <span className="text-[10px] font-semibold mt-0.5">Edit photo</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOwner ? (
                <>
                  <button
                    id="btn-owner-quick-edit"
                    type="button"
                    onClick={() => openSectionModal('settings')}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white ring-1 ring-[var(--hairline)] text-slate-800 text-[13px] font-semibold hover:-translate-y-px transition-transform cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit profile
                  </button>
                  <button
                    id="btn-owner-quick-share"
                    type="button"
                    onClick={handleShareProfile}
                    className="btn-ink inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-[13px] font-semibold hover:-translate-y-px transition-transform cursor-pointer"
                  >
                    {copiedProfile ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                    {copiedProfile ? 'Copied' : 'Share profile'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    id="btn-contact-external-user"
                    type="button"
                    onClick={() => onOpenContact(user)}
                    className="glass-button-primary inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-white text-[13px] font-semibold transition-transform hover:-translate-y-px cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Contact Me
                  </button>
                  <button
                    id="btn-quick-rate-user"
                    type="button"
                    onClick={() => openSectionModal('reviews')}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white ring-1 ring-[var(--hairline)] text-slate-800 text-[13px] font-semibold hover:-translate-y-px transition-transform cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                    Rate / Review
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4">
            <h2 className="font-display text-[30px] sm:text-[40px] text-[var(--ink)] break-words">{user.name}</h2>
            {user.headline && <p className="text-[14px] sm:text-[15px] text-slate-500 mt-1">{user.headline}</p>}

            <div className="flex flex-wrap items-center gap-2 mt-3">
              {user.location && (
                <span className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-slate-900/[0.045] text-[12px] font-medium text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-brand-600" />
                  {user.location}
                </span>
              )}
              {user.verified ? (
                <button
                  type="button"
                  onClick={() => isOwner && setIsVerifiedPricingOpen(true)}
                  className={`inline-flex items-center gap-1 h-8 px-3 rounded-full bg-brand-500/10 text-brand-700 text-[12px] font-semibold ${isOwner ? 'cursor-pointer hover:bg-brand-500/15' : 'cursor-default'}`}
                  title={isOwner ? 'Manage Verified Credibility subscription' : 'Verified Agent'}
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Verified Credibility
                </button>
              ) : isOwner ? (
                <button
                  type="button"
                  onClick={() => setIsVerifiedPricingOpen(true)}
                  className="glass-button-primary inline-flex items-center gap-1 h-8 px-3 rounded-full text-white text-[12px] font-semibold cursor-pointer active:scale-95 transition-transform"
                  title="Activate Verified Tick: ₦500/month or ₦5,520/year (-8%)"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Get Verified Tick (₦500/mo)
                </button>
              ) : null}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-5">
            {[
              { k: 'Listings', v: String(userPosts.length), on: () => openSectionModal('listings') },
              { k: 'Rating', v: user.rating.toFixed(1), on: () => openSectionModal('reviews'), star: true },
              { k: 'Reviews', v: String(user.reviewCount), on: () => openSectionModal('reviews') },
            ].map((st, i) => (
              <button
                key={st.k}
                type="button"
                onClick={st.on}
                style={{ animationDelay: `${120 + i * 70}ms` }}
                className="rise-in stat-tile group rounded-[20px] bg-white ring-1 ring-[var(--hairline)] px-3 py-3 sm:py-4 text-left hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-20px_rgba(15,23,42,0.5)] transition-all cursor-pointer"
              >
                <span className="flex items-center gap-1 font-display text-[24px] sm:text-[30px] text-[var(--ink)] leading-none">
                  {st.v}
                  {st.star && <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-amber-400 text-amber-400" />}
                </span>
                <span className="block text-[11.5px] sm:text-[12px] font-medium text-slate-500 mt-1.5">{st.k}</span>
              </button>
            ))}
          </div>

          {/* Your own Hive payout record (private: buyers and visitors never see payout accounts) */}
          {isOwner && (
            <div className="mt-5">
              <HiveRecordCard uid={user.id} record={user.hiveRecord ?? currentUser.hiveRecord} name={user.businessName || user.name} own />
            </div>
          )}

          {/* Sections */}
          <div className="mt-6">
            <div className="flex items-end justify-between gap-3 mb-3">
              <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--ink)]">{isOwner ? 'Your account' : 'More about ' + (user.name.split(' ')[0] || 'them')}</h3>
              <button
                id="btn-open-all-profile-sections"
                type="button"
                onClick={() => openSectionModal(isOwner ? 'role' : 'listings')}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand-600 hover:gap-1.5 transition-all cursor-pointer"
              >
                Open all
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              {[
                ...(isOwner ? [{ id: 'role' as const, label: 'Role & status', sub: tierDef.title, Icon: Award }] : []),
                { id: 'listings' as const, label: 'Listings', sub: `${userPosts.length} live`, Icon: Layers },
                { id: 'reviews' as const, label: 'Reviews', sub: `${user.reviewCount} from clients`, Icon: Star },
                { id: 'contact' as const, label: 'Contact', sub: 'Phone, WhatsApp, socials', Icon: Phone },
                ...(isOwner ? [{ id: 'wallet' as const, label: 'Wallet', sub: 'Balance, payouts, orders', Icon: DollarSign }] : []),
                ...(isOwner ? [{ id: 'settings' as const, label: 'Settings', sub: 'Profile and privacy', Icon: Edit3 }] : []),
              ].map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openSectionModal(t.id)}
                  style={{ animationDelay: `${160 + i * 50}ms` }}
                  className="rise-in group flex flex-col min-[480px]:flex-row items-start min-[480px]:items-center gap-2.5 min-[480px]:gap-3 p-3 rounded-[20px] bg-white ring-1 ring-[var(--hairline)] text-left hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-20px_rgba(15,23,42,0.5)] transition-all cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:-rotate-6">
                    <t.Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-semibold text-slate-900 min-[480px]:truncate">{t.label}</span>
                    <span className="block text-[11px] text-slate-500 line-clamp-2 min-[480px]:truncate">{t.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* POPUP MODAL: DISPLAYS ALL THE SECTION CONTENTS WHEN THE MASTER BUTTON IS CLICKED */}
      {/* ========================================================================= */}
      {isSectionsModalOpen && createPortal(
        <div 
          id="profile-sections-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setIsSectionsModalOpen(false)}
        >
          <div 
            id="profile-sections-modal-dialog"
            className="detail-sheet w-full max-w-3xl rounded-[30px] flex flex-col my-auto max-h-[88dvh] overflow-hidden animate-in slide-in-from-bottom-4 zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center shrink-0">
                  <Layers className="w-[18px] h-[18px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold tracking-[-0.02em] text-[15px] sm:text-[17px] text-slate-900 truncate">
                    {isOwner ? 'My Account Sections & Hub' : `${user.name}'s Profile Details`}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {isOwner ? 'Manage your role, listings, private earnings, and details' : 'View verified role, listings, and client reviews'}
                  </p>
                </div>
              </div>

              <button
                id="btn-close-profile-sections-modal"
                type="button"
                onClick={() => setIsSectionsModalOpen(false)}
                className="hdr-icon w-9 h-9 rounded-full bg-white ring-1 ring-slate-900/[0.07] text-slate-600 hover:text-slate-900 hover:rotate-90 flex items-center justify-center transition-all duration-500 cursor-pointer shrink-0 ml-2"
                aria-label="Close sections modal"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Section Tabs Navigation */}
            <div className="px-4 sm:px-6 py-2.5 border-b border-[var(--hairline)] flex items-center gap-1.5 overflow-x-auto shrink-0 no-scrollbar">
              {isOwner && (
                <button
                  type="button"
                  onClick={() => setActiveSectionTab('role')}
                  className={`h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap transition-all duration-300 cursor-pointer ${
                    activeSectionTab === 'role'
                      ? 'bg-[#e11d2e] text-white shadow-[0_8px_18px_-10px_rgba(225,29,46,0.9)]'
                      : 'bg-white text-slate-700 hover:text-slate-950 ring-1 ring-[var(--hairline)]'
                  }`}
                >
                  Role & Status
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveSectionTab('listings')}
                className={`h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap transition-all duration-300 cursor-pointer ${
                  activeSectionTab === 'listings'
                    ? 'bg-[#e11d2e] text-white shadow-[0_8px_18px_-10px_rgba(225,29,46,0.9)]'
                    : 'bg-white text-slate-700 hover:text-slate-950 ring-1 ring-[var(--hairline)]'
                }`}
              >
                Listings ({userPosts.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveSectionTab('reviews')}
                className={`h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap transition-all duration-300 cursor-pointer ${
                  activeSectionTab === 'reviews'
                    ? 'bg-[#e11d2e] text-white shadow-[0_8px_18px_-10px_rgba(225,29,46,0.9)]'
                    : 'bg-white text-slate-700 hover:text-slate-950 ring-1 ring-[var(--hairline)]'
                }`}
              >
                Reviews ({user.reviewCount})
              </button>

              <button
                type="button"
                onClick={() => setActiveSectionTab('contact')}
                className={`h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap transition-all duration-300 cursor-pointer ${
                  activeSectionTab === 'contact'
                    ? 'bg-[#e11d2e] text-white shadow-[0_8px_18px_-10px_rgba(225,29,46,0.9)]'
                    : 'bg-white text-slate-700 hover:text-slate-950 ring-1 ring-[var(--hairline)]'
                }`}
              >
                Contact
              </button>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => setActiveSectionTab('wallet')}
                  className={`h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap transition-all duration-300 cursor-pointer ${
                    activeSectionTab === 'wallet'
                      ? 'bg-[#e11d2e] text-white shadow-[0_8px_18px_-10px_rgba(225,29,46,0.9)]'
                      : 'bg-white text-slate-700 hover:text-slate-950 ring-1 ring-[var(--hairline)]'
                  }`}
                >
                  Wallet
                </button>
              )}

              {isOwner && (
                <button
                  type="button"
                  onClick={() => setActiveSectionTab('settings')}
                  className={`h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap transition-all duration-300 cursor-pointer ${
                    activeSectionTab === 'settings'
                      ? 'bg-[#e11d2e] text-white shadow-[0_8px_18px_-10px_rgba(225,29,46,0.9)]'
                      : 'bg-white text-slate-700 hover:text-slate-950 ring-1 ring-[var(--hairline)]'
                  }`}
                >
                  Settings
                </button>
              )}
            </div>

            {/* Scrollable Modal Body: Contains the selected section contents */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 overscroll-contain">
              {/* SECTION 1: ROLE & STATUS (OWNER ONLY) */}
              {isOwner && activeSectionTab === 'role' && (
                <div className="space-y-4">
                  <UserTierDashboard
                    user={user}
                    currentUser={currentUser}
                    postsCount={userPosts.length}
                    onUpdateUser={onUpdateUser}
                  />
                </div>
              )}

              {/* SECTION 2: LISTINGS */}
              {activeSectionTab === 'listings' && (
                <div className="space-y-4">

                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">
                        {isOwner ? 'My Posted Listings' : `${user.name}'s Listings`}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {userPosts.length} active items published
                      </p>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSectionsModalOpen(false);
                          onOpenCreatePost();
                        }}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Post New Listing</span>
                      </button>
                    )}
                  </div>

                  {userPosts.length === 0 ? (
                    <div className="text-center py-12 px-4 border-2 border-dashed border-slate-200 rounded-2xl">
                      <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-700">No listings posted yet</p>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsSectionsModalOpen(false);
                            onOpenCreatePost();
                          }}
                          className="mt-3 inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Create First Listing</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {userPosts.map((post) => (
                        <div
                          key={post.id}
                          onClick={() => {
                            if (deleteConfirmPostId === post.id) return;
                            setIsSectionsModalOpen(false);
                            onOpenPost(post);
                          }}
                          className="relative p-3 rounded-2xl border border-slate-200 hover:border-brand-300 hover:shadow-md transition-all cursor-pointer flex space-x-3 items-center group bg-white"
                        >
                          <img
                            src={post.images[0]}
                            alt={post.title}
                            className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="inline-block text-[9px] font-bold uppercase text-brand-600 bg-brand-50 px-1.5 py-0.2 rounded border border-brand-100">
                              {categoryName(post)}
                            </span>
                            <h5 className="text-xs font-bold text-slate-900 group-hover:text-brand-600 truncate mt-0.5">
                              {post.title}
                            </h5>
                            <div className="flex items-center space-x-2 text-xs text-slate-500 mt-1">
                              <span className="font-black text-slate-950">{formatPrice(post.price)}</span>
                              <span>•</span>
                              <span className="text-[11px] text-slate-500 truncate">{post.neighborhood}</span>
                            </div>
                          </div>

                          {isOwner && onDeletePost && (
                            deleteConfirmPostId === post.id ? (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute inset-0 rounded-2xl bg-white/97 border border-red-200 flex items-center justify-center gap-2 px-3 z-10"
                              >
                                <span className="text-[11px] font-bold text-slate-700 mr-1">Delete this listing?</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeletePost(post.id);
                                    setDeleteConfirmPostId(null);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-black cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmPostId(null)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-black cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="shrink-0 flex flex-col sm:flex-row gap-1.5">
                                {onEditPost && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onEditPost(post);
                                    }}
                                    title="Edit listing"
                                    aria-label="Edit listing"
                                    className="edit-listing-btn w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteConfirmPostId(post.id);
                                  }}
                                  title="Delete listing"
                                  aria-label="Delete listing"
                                  className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-300 text-slate-400 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SECTION 3: RATINGS & REVIEWS */}
              {activeSectionTab === 'reviews' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">
                        Client Ratings & Reviews
                      </h4>
                      <p className="text-xs text-slate-500">
                        {user.reviewCount} verified client feedbacks
                      </p>
                    </div>

                    {!isOwner && (
                      hasReviewedAlready ? (
                        <span className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>You've already reviewed this profile</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowRatingForm(!showRatingForm)}
                          className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                          <span>{showRatingForm ? 'Cancel Review' : 'Write a Review'}</span>
                        </button>
                      )
                    )}
                  </div>

                  {/* Rating Summary Box */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50/50 border border-amber-200 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-3xl sm:text-4xl font-black text-amber-950">
                        {user.rating.toFixed(1)}
                      </span>
                      <div>
                        <div className="flex items-center space-x-0.5 text-amber-500">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star 
                              key={s} 
                              className={`w-4 h-4 ${s <= Math.round(user.rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} 
                            />
                          ))}
                        </div>
                        <span className="text-xs text-amber-900 font-bold block mt-0.5">
                          Based on {user.reviewCount} verified reviews
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Submit Review Form (for external clients) */}
                  {showRatingForm && !isOwner && (
                    <form onSubmit={handleSubmitReview} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <h5 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                        Submit Your Feedback for {user.name}
                      </h5>

                      <p className="text-[11px] text-slate-500">
                        Posting as <span className="font-bold text-slate-700">{currentUser.name}</span>
                      </p>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Select Star Rating</label>
                        <div className="flex items-center space-x-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setNewRatingScore(star)}
                              onMouseEnter={() => setHoverRatingScore(star)}
                              onMouseLeave={() => setHoverRatingScore(0)}
                              className="p-1 cursor-pointer"
                            >
                              <Star
                                className={`w-6 h-6 transition-colors ${
                                  (hoverRatingScore || newRatingScore) >= star
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="text-xs font-black text-slate-700 ml-2">
                            {hoverRatingScore || newRatingScore} Stars
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Your Experience / Review</label>
                        <textarea
                          rows={3}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Describe your transaction, responsiveness, and service quality..."
                          className="w-full text-xs bg-white border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                          required
                        />
                      </div>

                      <div className="flex justify-end space-x-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowRatingForm(false)}
                          className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="inline-flex items-center space-x-1 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-black shadow-xs cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Publish Review</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Reviews List */}
                  <div className="space-y-3">
                    {user.reviews && user.reviews.length > 0 ? (
                      user.reviews.map((rev) => (
                        <div key={rev.id} className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-1.5 relative">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2.5">
                              <img
                                src={rev.authorAvatar || initialsAvatar(rev.authorName || '?')}
                                alt={rev.authorName}
                                className="w-7 h-7 rounded-full object-cover border border-slate-200"
                              />
                              <span className="font-bold text-xs text-slate-900">{rev.authorName}</span>
                              {rev.authorId === currentUser.id && (
                                <span className="text-[9px] font-black uppercase text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded border border-brand-100">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="flex items-center space-x-2">
                              <div className="flex items-center space-x-1 text-amber-500">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-3 h-3 ${s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                                  />
                                ))}
                              </div>
                              {rev.authorId === currentUser.id && onDeleteReview && (
                                reviewDeleteConfirmId === rev.id ? (
                                  <div className="flex items-center space-x-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteReview(user.id, rev.id);
                                        setReviewDeleteConfirmId(null);
                                      }}
                                      className="text-[10px] font-black text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded-lg cursor-pointer"
                                    >
                                      Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReviewDeleteConfirmId(null)}
                                      className="text-[10px] font-black text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-lg cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setReviewDeleteConfirmId(rev.id)}
                                    title="Delete your review"
                                    className="w-6 h-6 rounded-lg bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-300 text-slate-400 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                          <span className="text-[10px] text-slate-400 block">{rev.date}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 text-center py-6">
                        No reviews posted yet. Be the first to leave feedback!
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* SECTION: CONTACT CHANNELS */}
              {activeSectionTab === 'contact' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-black text-slate-900">
                      Direct Communication Channels
                    </h4>
                    <p className="text-xs text-slate-500">
                      Reach out directly to {user.name} through verified channels
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {user.socials.phone && (
                      <a
                        href={`tel:${user.socials.phone}`}
                        className="p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 flex items-center space-x-3 transition-colors"
                      >
                        <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">Phone</span>
                          <span className="text-xs font-bold text-slate-900 truncate block">{user.socials.phone}</span>
                        </div>
                      </a>
                    )}

                    {user.socials.whatsapp && (
                      <a
                        href={`https://wa.me/${user.socials.whatsapp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3.5 rounded-2xl border border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/40 flex items-center space-x-3 transition-colors"
                      >
                        <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                          <MessageCircle className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-emerald-700 uppercase block">WhatsApp</span>
                          <span className="text-xs font-bold text-slate-900 truncate block">{user.socials.whatsapp}</span>
                        </div>
                      </a>
                    )}

                    {user.socials.email && (
                      <a
                        href={`mailto:${user.socials.email}`}
                        className="p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 flex items-center space-x-3 transition-colors"
                      >
                        <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">Email</span>
                          <span className="text-xs font-bold text-slate-900 truncate block">{user.socials.email}</span>
                        </div>
                      </a>
                    )}

                    {user.socials.x && (
                      <div className="p-3.5 rounded-2xl border border-slate-200 flex items-center space-x-3">
                        <div className="p-2 rounded-xl bg-slate-900 text-white">
                          <span className="text-xs font-black">𝕏</span>
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">X / Twitter</span>
                          <span className="text-xs font-bold text-slate-900 truncate block">{user.socials.x}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SECTION: WALLET (OWNER ONLY) */}
              {activeSectionTab === 'wallet' && isOwner && <WalletSection />}

              {/* SECTION 6: SETTINGS (OWNER ONLY) */}
              {activeSectionTab === 'settings' && isOwner && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <h4 className="text-sm font-black text-slate-900">
                      Edit Profile & Channel Settings
                    </h4>
                    <span className="text-[11px] text-slate-400">Owner Preferences</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Location</label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Professional Headline</label>
                    <input
                      type="text"
                      value={formData.headline}
                      onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">WhatsApp Number</label>
                      <input
                        type="text"
                        placeholder="+234 801 234 5678"
                        value={formData.socials.whatsapp || ''}
                        onChange={(e) => handleSocialChange('whatsapp', e.target.value)}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        placeholder="+234 801 234 5678"
                        value={formData.socials.phone || ''}
                        onChange={(e) => handleSocialChange('phone', e.target.value)}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        placeholder="agent@domain.com"
                        value={formData.socials.email || ''}
                        onChange={(e) => handleSocialChange('email', e.target.value)}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">X Handle</label>
                      <input
                        type="text"
                        placeholder="@username"
                        value={formData.socials.x || ''}
                        onChange={(e) => handleSocialChange('x', e.target.value)}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                      />
                    </div>
                  </div>

                  {/* Verified Credibility Subscription Settings Card */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white space-y-3 border border-slate-700 shadow-md">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <ShieldCheck className="w-5 h-5 text-brand-400" />
                        <span className="text-xs font-black">Verified Credibility Tick</span>
                      </div>
                      {user.verified ? (
                        <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                          Active {user.verificationPlan ? `(${user.verificationPlan})` : ''}
                        </span>
                      ) : (
                        <span className="text-[10px] font-black bg-white/20 text-white/90 px-2 py-0.5 rounded-full">
                          Unverified
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-white/80 leading-relaxed">
                      Display the official Verified Tick on your profile header, listings, and client reviews. ₦500/month or ₦5,520/year (-8% annual discount).
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsVerifiedPricingOpen(true)}
                      className="w-full py-2.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-black transition-all cursor-pointer flex items-center justify-center space-x-1.5 shadow-sm active:scale-98"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>{user.verified ? 'Manage / Renew Verified Tick' : 'Get Verified Tick (₦500/mo)'}</span>
                    </button>
                  </div>

                  {/* Legal — Terms & Privacy */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <span className="text-xs font-black text-slate-700 block">Legal</span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setLegalModalType('terms')}
                        className="py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        Terms of Service
                      </button>
                      <button
                        type="button"
                        onClick={() => setLegalModalType('privacy')}
                        className="py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        Privacy Policy
                      </button>
                    </div>
                  </div>

                  {onCancelVerification && user.verified && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <span className="text-xs font-black text-slate-700 block">Verified Tick Subscription</span>
                      {isCancelVerificationOpen ? (
                        <div className="space-y-2">
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            This immediately removes your Verified badge. You can re-subscribe anytime from the Pricing page.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onCancelVerification();
                                setIsCancelVerificationOpen(false);
                              }}
                              className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-black cursor-pointer"
                            >
                              Yes, Cancel It
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsCancelVerificationOpen(false)}
                              className="flex-1 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-black cursor-pointer"
                            >
                              Keep It
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsCancelVerificationOpen(true)}
                          className="w-full py-2.5 px-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          Cancel Verification
                        </button>
                      )}
                    </div>
                  )}

                  {onSignOut && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="w-full py-2.5 px-4 rounded-xl bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-700 text-xs font-black transition-colors cursor-pointer"
                    >
                      Sign Out
                    </button>
                  )}

                  {onDeleteAccount && (
                    <div className="p-4 rounded-2xl bg-red-50/60 border border-red-200 space-y-2.5">
                      <span className="text-xs font-black text-red-700 block">Danger Zone</span>
                      {isDeleteAccountOpen ? (
                        <div className="space-y-2.5">
                          <p className="text-[11px] text-red-700 leading-relaxed">
                            This permanently deletes your account and all of your data. This can't be undone.
                            Type <span className="font-black">DELETE</span> to confirm.
                          </p>
                          <input
                            type="text"
                            value={deleteAccountConfirmText}
                            onChange={(e) => setDeleteAccountConfirmText(e.target.value)}
                            placeholder="Type DELETE"
                            className="w-full px-3 py-2 rounded-lg border border-red-300 text-xs outline-none focus:ring-2 focus:ring-red-400/40"
                          />
                          {deleteAccountError && (
                            <p className="text-[11px] font-bold text-red-700">{deleteAccountError}</p>
                          )}
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={deleteAccountConfirmText !== 'DELETE' || isDeletingAccount}
                              onClick={async () => {
                                setDeleteAccountError('');
                                setIsDeletingAccount(true);
                                const result = await onDeleteAccount();
                                setIsDeletingAccount(false);
                                if (!result.ok) {
                                  setDeleteAccountError(result.error || 'Failed to delete your account. Please try again.');
                                }
                                // On success, the auth listener redirects away from this screen automatically.
                              }}
                              className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-black cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isDeletingAccount ? 'Deleting...' : 'Permanently Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsDeleteAccountOpen(false);
                                setDeleteAccountConfirmText('');
                                setDeleteAccountError('');
                              }}
                              className="flex-1 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-black cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsDeleteAccountOpen(true)}
                          className="w-full py-2.5 px-4 rounded-xl bg-white border border-red-300 hover:border-red-400 text-red-700 text-[11px] font-black transition-colors cursor-pointer"
                        >
                          Delete My Account
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setActiveSectionTab(isOwner ? 'role' : 'listings')}
                      className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center space-x-1 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-black shadow-xs cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Footer credit — only shown here, on the Profile Settings page */}
              {activeSectionTab === 'settings' && isOwner && (
                <div className="pt-2 -mx-4 sm:-mx-6">
                  <Footer />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-4 py-2.5 sm:px-6 sm:py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
              <span className="text-[11px] text-slate-500 truncate">
                AgentsHQ Member Directory
              </span>
              <button
                type="button"
                onClick={() => setIsSectionsModalOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ,
        document.body
      )}

      {/* Verified Pricing & Subscription Modal */}
      <VerifiedPricingModal
        isOpen={isVerifiedPricingOpen}
        onClose={() => setIsVerifiedPricingOpen(false)}
        currentUser={currentUser}
        onActivateVerification={handleActivateVerification}
      />

      {/* Terms of Service / Privacy Policy Modal */}
      <LegalModal
        isOpen={legalModalType !== null}
        onClose={() => setLegalModalType(null)}
        type={legalModalType || 'terms'}
        zIndex="z-[85]"
      />
    </div>
  );
};
