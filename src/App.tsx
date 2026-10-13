import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import { rememberReferral, trackReferral, lookupReferrer, syncReferrals } from './lib/referrals';
import { useSiteSettings, AnnouncementBar, MaintenanceScreen } from './components/SiteStatus';
import { UpdatesBanner } from './components/UpdatesBanner';
import {
  Search,
  TrendingUp,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Category, CategoryItem, ListingPost, PosterProfile, AppNotification } from './types';
import { DEFAULT_CATEGORIES } from './data/categories';
import { freshProfile } from './lib/accountStorage';
import { Header } from './components/Header';
import { PostCard } from './components/PostCard';
import { BottomNav } from './components/BottomNav';
import { SideMenu } from './components/SideMenu';
import {
  setEmailNotificationPreference,
  deleteAccount as apiDeleteAccount,
  fetchListings,
  fetchListing,
  createListing,
  updateListing,
  deleteListing,
  toggleLike,
  toggleBookmark,
  recordShare,
  recordContact,
  bookListing,
  fetchProfile,
  updateMyProfile,
  cancelVerification,
  postReview,
  deleteReview,
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
  uploadImage,
  subscribeLive,
  timeAgo,
  withAvatar,
  rankListings,
  prioritySupportLink,
  NewListingInput,
  BookingInput,
  ProfileUpdate,
} from './lib/api';
import { useBodyScrollLock } from './lib/scrollLock';
import { getEscrowConfig } from './lib/escrow';

interface AppProps {
  authUser: {
    uid: string;
    name: string;
    email: string;
    businessName?: string;
    emailNotifications?: boolean;
    profile?: PosterProfile;
  } | null;
  onSignOut: () => void;
  onAccountDeleted: () => void;
  onRequireAuth: () => void;
}


// Screens and pop-ups load on demand (only when first opened), so the first page load
// only downloads the feed.
const ContactMeModal = lazy(() => import('./components/ContactMeModal').then((m) => ({ default: m.ContactMeModal })));
const ShareModal = lazy(() => import('./components/ShareModal').then((m) => ({ default: m.ShareModal })));
const PostDetailModal = lazy(() => import('./components/PostDetailModal').then((m) => ({ default: m.PostDetailModal })));
const CreatePostModal = lazy(() => import('./components/CreatePostModal').then((m) => ({ default: m.CreatePostModal })));
const ProfileView = lazy(() => import('./components/ProfileView').then((m) => ({ default: m.ProfileView })));
const ExploreView = lazy(() => import('./components/ExploreView').then((m) => ({ default: m.ExploreView })));
const LikedView = lazy(() => import('./components/LikedView').then((m) => ({ default: m.LikedView })));
const PricingView = lazy(() => import('./components/PricingView').then((m) => ({ default: m.PricingView })));
const NotificationSettingsModal = lazy(() => import('./components/NotificationSettingsModal').then((m) => ({ default: m.NotificationSettingsModal })));
const AiAgentsModal = lazy(() => import('./components/AiAgentsModal').then((m) => ({ default: m.AiAgentsModal })));
const WalletModal = lazy(() => import('./components/WalletModal').then((m) => ({ default: m.WalletModal })));
const AdminEscrowConsole = lazy(() => import('./components/hive/AdminEscrowConsole').then((m) => ({ default: m.AdminEscrowConsole })));
const UserProfileModal = lazy(() => import('./components/UserProfileModal').then((m) => ({ default: m.UserProfileModal })));
const BoostListingModal = lazy(() => import('./components/BoostListingModal').then((m) => ({ default: m.BoostListingModal })));

type Tab = 'feed' | 'explore' | 'pricing' | 'liked' | 'profile';

export default function App({ authUser, onSignOut, onAccountDeleted, onRequireAuth }: AppProps) {
  const isGuest = !authUser;

  // Guards a gated action (contact, buy/book, like, post a listing) — guests get sent to
  // sign up instead of performing it.
  const requireAuthOrRun = (action: () => void) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    action();
  };

  // ---------- real data from the backend ----------

  const [posts, setPosts] = useState<ListingPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState('');

  // Your own profile (public fields come from the server; guests get a blank profile).
  const [currentUser, setCurrentUser] = useState<PosterProfile>(() =>
    withAvatar(
      authUser?.profile
        ? { ...authUser.profile, email: authUser.email, authUid: authUser.uid }
        : freshProfile(authUser ? { uid: authUser.uid, name: authUser.name, email: authUser.email } : null)
    )
  );

  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadListings = useCallback(async () => {
    const result = await fetchListings();
    if (result.ok && result.listings) {
      setPosts(result.listings);
      setPostsError('');
    } else {
      setPostsError(result.error || 'Could not load listings.');
    }
    setPostsLoading(false);
  }, []);

  const loadMyProfile = useCallback(async () => {
    if (!authUser) return;
    const result = await fetchProfile(authUser.uid);
    if (result.ok && result.profile) {
      setCurrentUser((prev) => ({ ...prev, ...result.profile, email: authUser.email }));
    }
  }, [authUser?.uid]);

  const loadNotifications = useCallback(async () => {
    if (!authUser) return;
    const result = await fetchNotifications();
    if (result.ok && result.notifications) setNotifications(result.notifications);
  }, [authUser?.uid]);

  useEffect(() => {
    loadListings();
    loadMyProfile();
    loadNotifications();
  }, [loadListings, loadMyProfile, loadNotifications]);

  // Keep "2h ago" labels fresh.
  const [, setClock] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setClock((c) => c + 1), 60000);
    return () => clearInterval(t);
  }, []);

  // Applies a changed public profile everywhere it's shown.
  const applyProfile = useCallback(
    (profile: PosterProfile) => {
      setPosts((prev) => prev.map((p) => (p.poster.id === profile.id ? { ...p, poster: { ...p.poster, ...profile } } : p)));
      setViewingProfile((prev) => (prev && prev.id === profile.id ? { ...prev, ...profile } : prev));
      setDetailModal((prev) =>
        prev.post && prev.post.poster.id === profile.id ? { ...prev, post: { ...prev.post, poster: { ...prev.post.poster, ...profile } } } : prev
      );
      if (authUser && profile.id === authUser.uid) setCurrentUser((prev) => ({ ...prev, ...profile }));
    },
    [authUser?.uid]
  );

  // Live updates: new/deleted listings, like & share counts, profile changes, and this
  // account's own notifications (which the server delivers 3 seconds after the activity).
  const firstConnect = useRef(true);
  useEffect(() => {
    return subscribeLive({
      onReady: () => {
        if (firstConnect.current) {
          firstConnect.current = false;
          return;
        }
        // Reconnected — pick up anything missed while offline.
        loadListings();
        loadNotifications();
      },
      onListing: (listing) =>
        setPosts((prev) => {
          const existing = prev.find((p) => p.id === listing.id);
          const merged = existing ? { ...listing, isLiked: existing.isLiked, isBookmarked: existing.isBookmarked } : listing;
          return existing ? prev.map((p) => (p.id === listing.id ? merged : p)) : [merged, ...prev];
        }),
      onListingDeleted: (id) => {
        setPosts((prev) => prev.filter((p) => p.id !== id));
        setDetailModal((prev) => (prev.post?.id === id ? { isOpen: false, post: null } : prev));
      },
      onListingStats: (stats) => {
        const patch = (p: ListingPost): ListingPost =>
          p.id === stats.id
            ? { ...p, likesCount: stats.likesCount ?? p.likesCount, sharesCount: stats.sharesCount ?? p.sharesCount }
            : p;
        setPosts((prev) => prev.map(patch));
        setDetailModal((prev) => (prev.post ? { ...prev, post: patch(prev.post) } : prev));
      },
      onProfile: applyProfile,
      onNotification: (n) => setNotifications((prev) => (prev.some((x) => x.id === n.id) ? prev : [n, ...prev])),
    });
  }, [loadListings, loadNotifications, applyProfile]);

  // Signed in: hand any referral links opened while signed out to the server, so the
  // commission still goes to the right person.
  useEffect(() => {
    if (authUser) syncReferrals();
  }, [authUser]);

  const [activeReferral, setActiveReferral] = useState<{
    code: string;
    name: string;
    userId?: string;
  } | null>(null);

  // Categories: the built-in ones plus any custom category someone has posted under.
  const categories = useMemo<CategoryItem[]>(() => {
    const known = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
    const custom: CategoryItem[] = [];
    for (const p of posts) {
      if (!known.has(p.category)) {
        known.add(p.category);
        custom.push({ id: p.category, label: p.categoryLabel || p.category, isCustom: true });
      }
    }
    return [...DEFAULT_CATEGORIES, ...custom];
  }, [posts]);
  const [extraCategories, setExtraCategories] = useState<CategoryItem[]>([]);
  const allCategories = useMemo(
    () => [...categories, ...extraCategories.filter((c) => !categories.some((k) => k.id === c.id))],
    [categories, extraCategories]
  );

  const [activeTab, setActiveTab] = useState<Tab>('feed');
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  // "Add Hive account" (affiliate-link warning, profile record card) opens the wallet.
  useEffect(() => {
    const open = () => {
      if (isGuest) return onRequireAuth();
      setIsWalletModalOpen(true);
    };
    window.addEventListener('agentshq-open-wallet', open);
    return () => window.removeEventListener('agentshq-open-wallet', open);
  }, [isGuest, onRequireAuth]);
  const [isAiAgentsModalOpen, setIsAiAgentsModalOpen] = useState(false);
  // Escrow admins (the server decides; this only shows the menu entry).
  const [isAdmin, setIsAdmin] = useState(false);
  const siteSettings = useSiteSettings();
  const [isAdminConsoleOpen, setIsAdminConsoleOpen] = useState(false);
  useEffect(() => {
    if (isGuest) {
      setIsAdmin(false);
      return;
    }
    getEscrowConfig().then((r) => setIsAdmin(Boolean(r.ok && r.isAdmin)));
  }, [isGuest, authUser?.uid]);
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(authUser?.emailNotifications !== false);

  const handleToggleEmailNotifications = (enabled: boolean) => {
    setEmailNotificationsEnabled(enabled);
    if (!isGuest) setEmailNotificationPreference(enabled);
  };

  const handleSetActiveTab = (tab: Tab) => {
    if ((tab === 'profile' || tab === 'liked') && isGuest) {
      onRequireAuth();
      return;
    }
    setActiveTab(tab);
  };
  const [selectedCategory, setSelectedCategory] = useState<Category>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Modals state
  const [contactModal, setContactModal] = useState<{
    isOpen: boolean;
    poster: PosterProfile | null;
    postTitle?: string;
  }>({
    isOpen: false,
    poster: null,
  });

  const [shareModal, setShareModal] = useState<{
    isOpen: boolean;
    post: ListingPost | null;
  }>({
    isOpen: false,
    post: null,
  });

  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    post: ListingPost | null;
  }>({
    isOpen: false,
    post: null,
  });

  const [viewingProfile, setViewingProfile] = useState<PosterProfile | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  // The listing being edited (the create form opens pre-filled with it), or null for a new post.
  const [editingPost, setEditingPost] = useState<ListingPost | null>(null);
  const handleOpenCreatePost = () =>
    requireAuthOrRun(() => {
      setEditingPost(null);
      setIsCreateOpen(true);
    });
  const handleOpenEditPost = (post: ListingPost) =>
    requireAuthOrRun(() => {
      if (post.poster.id !== currentUser.id) return;
      setEditingPost(post);
      setIsCreateOpen(true);
    });

  // Featured Boost checkout (optionally for a specific listing you own)
  const [boostModal, setBoostModal] = useState<{ isOpen: boolean; listingId?: string }>({ isOpen: false });
  const handleOpenBoost = (post?: ListingPost) => requireAuthOrRun(() => setBoostModal({ isOpen: true, listingId: post?.id }));
  const handleBoosted = (listing: ListingPost) => {
    patchPost(listing.id, { isFeatured: listing.isFeatured, featuredUntil: listing.featuredUntil });
  };

  // A short-lived banner for action errors (e.g. a like that failed to save).
  const [actionError, setActionError] = useState('');
  useEffect(() => {
    if (!actionError) return;
    const t = setTimeout(() => setActionError(''), 5000);
    return () => clearTimeout(t);
  }, [actionError]);

  // Deep linking (?post=<id>) & referral parsing (&ref=<code>&refName=...&refUserId=...)
  useEffect(() => {
    const handleUrlQuery = async () => {
      const params = new URLSearchParams(window.location.search);
      const targetPostId = params.get('post');
      if (targetPostId) {
        const found = posts.find((p) => p.id === targetPostId);
        if (found) {
          setDetailModal({ isOpen: true, post: found });
        } else if (!postsLoading) {
          const result = await fetchListing(targetPostId);
          if (result.ok && result.listing) setDetailModal({ isOpen: true, post: result.listing });
        }
      }
      // Shared profile link (?profile=<id>)
      const targetProfileId = params.get('profile');
      if (targetProfileId && !postsLoading && /^[A-Za-z0-9_-]{1,128}$/.test(targetProfileId)) {
        const result = await fetchProfile(targetProfileId);
        if (result.ok && result.profile) setViewingProfile(result.profile);
      }
      const ref = params.get('ref');
      if (ref) {
        // Remember exactly whose link this is (for this listing), and show the referrer's real
        // name from their account — never the name written in the link, which anyone can edit.
        const refUserId = params.get('refUserId') || undefined;
        const stored = targetPostId ? rememberReferral(targetPostId, ref, refUserId) : null;
        if (stored && targetPostId) trackReferral(targetPostId);
        const looked = await lookupReferrer(ref, refUserId);
        if (looked.ok && looked.referrer) {
          setActiveReferral({ code: looked.referrer.code, name: looked.referrer.name, userId: refUserId });
        }
      }
    };

    handleUrlQuery();
    window.addEventListener('popstate', handleUrlQuery);
    return () => window.removeEventListener('popstate', handleUrlQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postsLoading]);

  // Whenever switching to another page/tab, start that page from the top
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const viewport = document.getElementById('app-viewport-wrapper');
    if (viewport) viewport.scrollTop = 0;
    const main = document.querySelector('main');
    if (main) main.scrollTop = 0;
  }, [activeTab]);

  // Keep the feed from scrolling behind an open modal (on iPhone it otherwise scrolls/bounces underneath).
  useBodyScrollLock(
    contactModal.isOpen ||
      shareModal.isOpen ||
      detailModal.isOpen ||
      isCreateOpen ||
      !!viewingProfile ||
      isNotificationSettingsOpen ||
      isWalletModalOpen ||
      isAiAgentsModalOpen ||
      boostModal.isOpen
  );

  // (The button flash on click is handled once, globally, in main.tsx.)

  const patchPost = (postId: string, patch: Partial<ListingPost>) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, ...patch } : p)));
    setDetailModal((prev) => (prev.post?.id === postId ? { ...prev, post: { ...prev.post, ...patch } } : prev));
  };

  // ---------- listings ----------

  const handleDeletePost = async (postId: string) => {
    const result = await deleteListing(postId);
    if (!result.ok) {
      setActionError(result.error || 'Could not delete this listing.');
      return;
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (detailModal.post?.id === postId) {
      setDetailModal({ isOpen: false, post: null });
      const url = new URL(window.location.href);
      url.searchParams.delete('post');
      window.history.pushState({}, '', url.toString());
    }
  };

  const handlePublishListing = async (input: NewListingInput): Promise<{ ok: boolean; error?: string }> => {
    if (editingPost) {
      const edited = await updateListing(editingPost.id, input);
      if (!edited.ok || !edited.listing) return { ok: false, error: edited.error || 'Could not save your changes.' };
      const updated = edited.listing;
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? { ...updated, isLiked: p.isLiked, isBookmarked: p.isBookmarked } : p)));
      setDetailModal((prev) => (prev.post?.id === updated.id ? { ...prev, post: { ...updated, isLiked: prev.post.isLiked, isBookmarked: prev.post.isBookmarked } } : prev));
      setEditingPost(null);
      return { ok: true };
    }
    const result = await createListing(input);
    if (!result.ok || !result.listing) return { ok: false, error: result.error || 'Could not publish your listing.' };
    const listing = result.listing;
    setPosts((prev) => (prev.some((p) => p.id === listing.id) ? prev : [listing, ...prev]));
    setActiveTab('feed');
    return { ok: true };
  };

  const handleAddCategory = (newCategory: CategoryItem) => {
    setExtraCategories((prev) => (prev.some((c) => c.id === newCategory.id) ? prev : [...prev, newCategory]));
  };

  // Saved-for-later (private to you)
  const handleBookmarkToggle = async (postId: string) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    const post = posts.find((p) => p.id === postId) || detailModal.post;
    if (!post) return;
    patchPost(postId, { isBookmarked: !post.isBookmarked });
    const result = await toggleBookmark(postId);
    if (!result.ok) {
      patchPost(postId, { isBookmarked: post.isBookmarked });
      setActionError(result.error || 'Could not save this listing.');
    } else {
      patchPost(postId, { isBookmarked: Boolean(result.saved) });
    }
  };

  // Like / unlike — the count is shared by everyone and updates live.
  const handleLikeNotify = async (postId: string) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    const post = posts.find((p) => p.id === postId) || detailModal.post;
    if (!post) return;
    const liked = !post.isLiked;
    patchPost(postId, { isLiked: liked, likesCount: Math.max(0, post.likesCount + (liked ? 1 : -1)) });
    const result = await toggleLike(postId);
    if (!result.ok) {
      patchPost(postId, { isLiked: post.isLiked, likesCount: post.likesCount });
      setActionError(result.error || 'Could not save your like.');
    } else {
      patchPost(postId, { isLiked: Boolean(result.liked), likesCount: result.likesCount ?? post.likesCount });
    }
  };

  const likedPostIds = useMemo(() => new Set(posts.filter((p) => p.isLiked).map((p) => p.id)), [posts]);

  const handleOpenContact = (posterOrPost: PosterProfile | ListingPost, title?: string) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    const isPost = 'poster' in posterOrPost;
    const owner = isPost ? posterOrPost.poster : posterOrPost;
    if (owner.id !== currentUser.id) {
      recordContact(owner.id, isPost ? posterOrPost.id : undefined).catch(() => {});
    }
    setContactModal({ isOpen: true, poster: owner, postTitle: isPost ? posterOrPost.title : title });
  };

  // Called by the share modal once a link is actually copied or shared.
  const handleShared = (post: ListingPost, method: string) => {
    if (!isGuest) recordShare(post.id, method).catch(() => {});
  };

  const handleOpenShare = (post: ListingPost) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    setShareModal({ isOpen: true, post });
  };

  const handleOpenDetail = (post: ListingPost) => {
    setDetailModal({ isOpen: true, post });
    const url = new URL(window.location.href);
    url.searchParams.set('post', post.id);
    window.history.pushState({}, '', url.toString());
  };

  const handleCloseDetail = () => {
    setDetailModal({ isOpen: false, post: null });
    const url = new URL(window.location.href);
    url.searchParams.delete('post');
    window.history.pushState({}, '', url.toString());
  };

  // Booking / order — saved on the server; the owner (and any referrer) are notified.
  const handleBuyListing = async (
    post: ListingPost,
    referrer?: { code?: string; name: string; userId?: string },
    booking?: Omit<BookingInput, 'referralCode'>
  ): Promise<{ ok: boolean; reference?: string; error?: string }> => {
    if (isGuest) {
      onRequireAuth();
      return { ok: false, error: 'Please sign in to book.' };
    }
    const result = await bookListing(post.id, {
      name: booking?.name || currentUser.name,
      phone: booking?.phone || '',
      email: booking?.email || '',
      date: booking?.date || '',
      timeSlot: booking?.timeSlot || '',
      bookingType: booking?.bookingType || '',
      notes: booking?.notes || '',
      referralCode: referrer?.code,
      referrerUid: referrer?.userId,
    });
    return result.ok ? { ok: true, reference: result.reference } : { ok: false, error: result.error || 'Could not place this booking.' };
  };

  // ---------- notifications (yours only) ----------

  const handleClearNotifications = () => {
    setNotifications([]);
    clearNotifications().catch(() => {});
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    markAllNotificationsRead().catch(() => {});
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    markNotificationRead(id).catch(() => {});
  };

  // ---------- your profile ----------

  // Saves the fields you changed. New photos (picked from your device) are uploaded first.
  const handleProfileEdit = async (updated: PosterProfile) => {
    if (updated.id !== currentUser.id) return;
    const changes: ProfileUpdate = {};
    for (const key of ['name', 'headline', 'location', 'businessName'] as const) {
      if ((updated[key] || '') !== (currentUser[key] || '')) changes[key] = updated[key] || '';
    }
    if (JSON.stringify(updated.socials || {}) !== JSON.stringify(currentUser.socials || {})) changes.socials = updated.socials || {};
    for (const key of ['avatar', 'coverImage'] as const) {
      const value = updated[key] || '';
      if (value !== (currentUser[key] || '')) {
        if (value.startsWith('data:')) {
          const upload = await uploadImage(value);
          if (!upload.ok || !upload.url) {
            setActionError(upload.error || 'Could not upload that photo.');
            return;
          }
          changes[key] = upload.url;
        } else {
          changes[key] = value;
        }
      }
    }
    if (!Object.keys(changes).length) return;
    const result = await updateMyProfile(changes);
    if (!result.ok || !result.profile) {
      setActionError(result.error || 'Could not save your profile.');
      return;
    }
    applyProfile(result.profile);
  };

  // Called after the server has confirmed a Paystack payment and activated the tick.
  const handleActivateVerification = () => {
    loadMyProfile();
  };

  const handleCancelVerification = async () => {
    const result = await cancelVerification();
    if (result.ok && result.profile) applyProfile(result.profile);
    else setActionError(result.error || 'Could not cancel verification.');
  };

  // ---------- reviews ----------

  const refreshProfile = async (uid: string) => {
    const result = await fetchProfile(uid);
    if (result.ok && result.profile) {
      applyProfile(result.profile);
      if (viewingProfile?.id === uid) setViewingProfile(result.profile);
      if (uid === currentUser.id) setCurrentUser((prev) => ({ ...prev, ...result.profile }));
    }
  };

  const handleRateUser = async (userId: string, rating: number, comment: string) => {
    const result = await postReview(userId, rating, comment);
    if (!result.ok) {
      setActionError(result.error || 'Could not publish your review.');
      return;
    }
    refreshProfile(userId);
  };

  const handleDeleteReview = async (userId: string, reviewId: string) => {
    const result = await deleteReview(userId, reviewId);
    if (!result.ok) {
      setActionError(result.error || 'Could not delete your review.');
      return;
    }
    refreshProfile(userId);
  };

  // ---------- account ----------

  const handleDeleteAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    if (isGuest) {
      return { ok: false, error: 'You need to be logged in to delete your account.' };
    }
    const result = await apiDeleteAccount();
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setPosts((prev) => prev.filter((p) => p.poster.id !== currentUser.id));
    setNotifications([]);
    onAccountDeleted();
    return { ok: true };
  };

  // Open any user's profile (loads their real profile and reviews)
  const handleOpenProfile = async (poster: PosterProfile) => {
    if (poster.id === currentUser.id) {
      handleSetActiveTab('profile');
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      return;
    }
    setViewingProfile(poster);
    const result = await fetchProfile(poster.id);
    if (result.ok && result.profile) setViewingProfile((prev) => (prev?.id === poster.id ? result.profile! : prev));
  };

  // Filtered Posts for the Feed
  // Featured listings are pinned first (in every category and in search), then listings
  // from Verified accounts, then the rest — newest first within each group.
  const filteredPosts = useMemo(() => {
    return rankListings(posts).filter((post) => {
      if (selectedCategory !== 'all' && post.category !== selectedCategory) return false;
      if (typeFilter !== 'all' && post.type.toLowerCase() !== typeFilter.toLowerCase()) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const haystack = [
          post.title,
          post.description,
          post.location,
          post.neighborhood,
          post.poster.name,
          post.category,
          ...post.features,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [posts, selectedCategory, typeFilter, searchQuery]);

  // Recompute relative times at render so they stay current.
  const withFreshTimes = (list: ListingPost[]) =>
    list.map((p) => (p.createdAtMs ? { ...p, createdAt: timeAgo(p.createdAtMs) } : p));
  const freshNotifications = notifications.map((n) => (n.createdAtMs ? { ...n, timestamp: timeAgo(n.createdAtMs) } : n));

  const bookmarkedPosts = useMemo(() => posts.filter((p) => p.isBookmarked), [posts]);
  const userPosts = useMemo(() => posts.filter((p) => p.poster.id === currentUser.id), [posts, currentUser.id]);

  return (
    <div className="min-h-dvh flex flex-col selection:bg-red-500 selection:text-white w-full relative overflow-x-hidden">
      {/* Calm canvas with faint colour glows (fixed, gradients only, so it's free while scrolling) */}
      <div className="aurora-canvas" aria-hidden="true" />
      {siteSettings?.maintenance && !isAdmin && <MaintenanceScreen message={siteSettings.maintenanceMessage} />}

      {/* Responsive App Viewport Container: Full screen width on desktop */}
      <div 
        id="app-viewport-wrapper"
        className="w-full min-h-dvh flex flex-col relative"
      >
        {/* Global Header with Red Branding & Category Strip & Desktop Nav */}
        <Header
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory={selectedCategory}
          setSelectedCategory={(cat) => {
            setSelectedCategory(cat);
            if (activeTab !== 'feed') setActiveTab('feed');
          }}
          onOpenCreate={handleOpenCreatePost}
          categories={allCategories}
          postsCount={filteredPosts.length}
          activeTab={activeTab}
          setActiveTab={handleSetActiveTab}
          currentUser={currentUser}
          likedCount={bookmarkedPosts.length}
          notifications={freshNotifications}
          onClearNotifications={handleClearNotifications}
          onMarkAllAsRead={handleMarkAllAsRead}
          onMarkNotificationRead={handleMarkNotificationRead}
          onHeightChange={setHeaderHeight}
          onOpenSideMenu={() => setIsSideMenuOpen(true)}
        />

        {/* Main Content Area: Responsive container up to max-w-7xl on desktop */}
        <main
          className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 pb-32 md:pb-14"
          style={{ paddingTop: headerHeight ? headerHeight + 20 : undefined }}
        >
          <AnnouncementBar settings={siteSettings} />
          {/* Active Tab Routing */}
          {activeTab === 'feed' && (
            <div id="feed-view-container" className="space-y-5">
              {/* Rotating updates (three banners, editable in /admin) */}
              {!!siteSettings?.banners?.length && <UpdatesBanner banners={siteSettings.banners} />}
              {/* Hero */}
              {selectedCategory === 'all' && !searchQuery && (
                <section id="feed-hero" className="relative overflow-hidden rounded-[32px] px-5 py-7 sm:px-10 sm:py-12 bg-white/70 border border-white/80 shadow-[0_0_0_1px_rgba(15,23,42,0.05),0_30px_70px_-40px_rgba(15,23,42,0.45)]">
                  <div aria-hidden="true" className="absolute -top-24 -right-16 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(255,77,94,0.28),transparent_65%)]" />
                  <div aria-hidden="true" className="absolute -bottom-28 left-1/3 w-96 h-96 rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.16),transparent_65%)]" />
                  {/* Floating escrow receipt (decorative, desktop) */}
                  <div aria-hidden="true" className="hidden lg:block absolute right-10 top-1/2 -translate-y-1/2 w-[320px]">
                    <div className="liquid-glass rounded-[26px] p-5 rotate-[-4deg] translate-x-6">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">AgentsHQ Escrow · example</span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-violet-100 text-violet-800">HELD</span>
                      </div>
                      <p className="mt-3 text-3xl font-black tracking-tight text-slate-950">
                        100.000 <span className="text-[#E31337]">HBD</span>
                      </p>
                      <p className="text-xs text-slate-500">Released when you confirm delivery</p>
                      <div className="mt-4 space-y-2">
                        {['Payment secured on-chain', 'Seller marked as sent', 'Awaiting your confirmation'].map((t, i) => (
                          <div key={t} className="flex items-center gap-2 text-[12px] font-semibold text-slate-700">
                            <span className={`w-4 h-4 rounded-full ${i < 2 ? 'bg-emerald-500' : 'bg-white border-2 border-slate-300'}`} />
                            {t}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="absolute -bottom-10 -left-6 liquid-glass rounded-2xl px-4 py-3 rotate-[3deg] flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-full bg-[var(--brand)] text-white text-xs font-black flex items-center justify-center">✓</span>
                      <span>
                        <span className="block text-[12px] font-black text-slate-900">Verified agent</span>
                        <span className="block text-[10px] text-slate-500">Checked profile & reviews</span>
                      </span>
                    </div>
                  </div>
                  <div className="relative max-w-3xl">
                    <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-slate-900/[0.06] text-[11px] font-black text-slate-700 tracking-tight">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]" />
                      {filteredPosts.length} live {filteredPosts.length === 1 ? 'listing' : 'listings'} right now
                    </span>
                    <h1 className="mt-4 text-[34px] leading-[1.02] sm:text-6xl font-black tracking-[-0.035em] display-gradient">
                      Find it. Book it.
                      <br />
                      Pay with protection.
                    </h1>
                    <p className="mt-3 sm:mt-4 text-[15px] sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                      Homes, shops, barbers and services from verified agents, with every crypto payment held in AgentsHQ escrow until you confirm delivery.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      <button type="button" onClick={() => document.getElementById('feed-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="btn-ink h-11 px-5 rounded-full text-sm font-black cursor-pointer">
                        Browse listings
                      </button>
                      <button type="button" onClick={handleOpenCreatePost} className="h-11 px-5 rounded-full text-sm font-black text-slate-900 bg-white border border-[var(--hairline)] shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                        List for free
                      </button>
                    </div>
                    <ul className="mt-6 grid grid-cols-3 gap-2 sm:gap-3 max-w-xl">
                      {[
                        { k: 'Escrow-protected', v: 'Paid out only on delivery' },
                        { k: 'Verified agents', v: 'Checked profiles & reviews' },
                        { k: 'On-chain receipts', v: 'Recorded on Hive' },
                      ].map((t) => (
                        <li key={t.k} className="rounded-2xl bg-white/80 border border-[var(--hairline)] px-3 py-2.5">
                          <p className="text-[11px] sm:text-xs font-black text-slate-900 leading-tight">{t.k}</p>
                          <p className="text-[10px] sm:text-[11px] text-slate-500 leading-snug mt-0.5">{t.v}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}

              {/* Results bar + type filter (iOS segmented control) */}
              <div id="feed-grid" className="scroll-mt-40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
                    {selectedCategory === 'all' ? (searchQuery ? 'Search results' : 'Fresh on AgentsHQ') : allCategories.find((c) => c.id === selectedCategory)?.label || 'Listings'}
                  </h2>
                  <span className="text-sm font-semibold text-slate-500">{filteredPosts.length}</span>
                </div>
                <div className="segmented flex self-start overflow-x-auto no-scrollbar max-w-full" role="group" aria-label="Listing type">
                  {['all', 'Let', 'Rent', 'Hire', 'Buy', 'Solution'].map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={typeFilter.toLowerCase() === item.toLowerCase()}
                      onClick={() => setTypeFilter(item)}
                      className="capitalize whitespace-nowrap cursor-pointer"
                    >
                      {item === 'all' ? 'All' : item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feed Items: Single column on mobile, 2 columns on tablet/desktop, 3 columns on wide screens */}
              {postsLoading ? (
                <div className="text-center py-20 glass-card rounded-3xl shadow-xs">
                  <Loader2 className="w-7 h-7 text-red-600 animate-spin mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-600">Loading live listings...</p>
                </div>
              ) : postsError && posts.length === 0 ? (
                <div className="text-center py-20 px-4 glass-card rounded-3xl shadow-xs">
                  <AlertCircle className="w-7 h-7 text-red-600 mx-auto mb-3" />
                  <h3 className="text-lg font-black text-slate-900">Couldn't load listings</h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-5">{postsError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setPostsLoading(true);
                      loadListings();
                    }}
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl glass-button-primary text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Try Again</span>
                  </button>
                </div>
              ) : posts.length === 0 ? (
                <div className="text-center py-20 px-4 glass-card rounded-3xl shadow-xs">
                  <h3 className="text-lg font-black text-slate-900">No listings yet</h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-5">
                    AgentsHQ only shows real listings from real people. Be the first to post a shop, home, barber or service.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenCreatePost}
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl glass-button-primary text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                  >
                    <span>Post a Listing</span>
                  </button>
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="text-center py-20 px-4 glass-card rounded-3xl shadow-xs">
                  <div className="w-16 h-16 rounded-full glass-panel text-red-500 flex items-center justify-center mx-auto mb-3">
                    <Search className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">No matching listings found</h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-5">
                    Try adjusting your search terms or category filters to see available shops, apartments, or services.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                      setTypeFilter('all');
                    }}
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl glass-button-primary text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Reset All Filters</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {withFreshTimes(filteredPosts).map((post, i) => (
                    <PostCard
                      index={i}
                      key={post.id}
                      post={post}
                      hasLiked={Boolean(post.isLiked)}
                      onLikeToggle={handleLikeNotify}
                      onBookmarkToggle={handleBookmarkToggle}
                      onOpenContact={handleOpenContact}
                      onOpenShare={handleOpenShare}
                      onOpenDetail={handleOpenDetail}
                      onOpenProfile={handleOpenProfile}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <Suspense fallback={<div className="py-20 flex justify-center"><Loader2 className="w-6 h-6 text-red-600 animate-spin" /></div>}>
          {activeTab === 'explore' && (
            <ExploreView
              onSelectCategory={(category) => {
                setSelectedCategory(category);
                setActiveTab('feed');
              }}
              posts={posts}
              onOpenContact={(poster) => handleOpenContact(poster)}
              onOpenPost={handleOpenDetail}
              onOpenProfile={handleOpenProfile}
            />
          )}

          {activeTab === 'pricing' && (
            <PricingView
              currentUser={currentUser}
              onActivateVerification={handleActivateVerification}
              onOpenCreate={handleOpenCreatePost}
              onBoostListing={() => handleOpenBoost()}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'liked' && (
            <LikedView
              likedPosts={withFreshTimes(bookmarkedPosts)}
              likedPostIds={likedPostIds}
              onLikeToggle={handleLikeNotify}
              onBookmarkToggle={handleBookmarkToggle}
              onOpenContact={handleOpenContact}
              onOpenShare={handleOpenShare}
              onOpenDetail={handleOpenDetail}
              onOpenProfile={handleOpenProfile}
              onGoToFeed={() => setActiveTab('feed')}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              user={currentUser}
              currentUser={currentUser}
              onUpdateUser={handleProfileEdit}
              onOpenContact={(profile) => handleOpenContact(profile)}
              userPosts={withFreshTimes(userPosts)}
              onOpenPost={handleOpenDetail}
              onDeletePost={handleDeletePost}
              onEditPost={handleOpenEditPost}
              onOpenCreatePost={handleOpenCreatePost}
              onSignOut={onSignOut}
              onDeleteAccount={handleDeleteAccount}
              onCancelVerification={handleCancelVerification}
              onRateUser={handleRateUser}
              onDeleteReview={handleDeleteReview}
              notifications={freshNotifications}
              onActivateVerification={handleActivateVerification}
            />
          )}
          </Suspense>
        </main>

        {/* Sleek Mobile Bottom Navigation */}
        <BottomNav
          activeTab={activeTab}
          setActiveTab={handleSetActiveTab}
          onOpenCreate={handleOpenCreatePost}
          likedCount={bookmarkedPosts.length}
        />
      </div>

      {/* Popout Modals (each is mounted only while open) */}
      <Suspense fallback={null}>
      {/* 1. Contact Me Popout List Modal */}
      {contactModal.poster && (
        <ContactMeModal
          poster={contactModal.poster}
          isOpen={contactModal.isOpen}
          onClose={() => setContactModal({ isOpen: false, poster: null })}
          postTitle={contactModal.postTitle}
        />
      )}

      {/* 2. Share Product / Direct Link Modal */}
      {shareModal.post && (
        <ShareModal
          post={shareModal.post}
          isOpen={shareModal.isOpen}
          onClose={() => setShareModal({ isOpen: false, post: null })}
          currentUser={currentUser}
          onShared={(method) => shareModal.post && handleShared(shareModal.post, method)}
        />
      )}

      {/* 3. Deep Link / Full Listing Detail Modal with Affiliate Referral Credit & Checkout */}
      {detailModal.isOpen && detailModal.post && (
      <PostDetailModal
        post={detailModal.post}
        isOpen={detailModal.isOpen}
        onClose={handleCloseDetail}
        onLikeToggle={handleLikeNotify}
        hasLiked={detailModal.post ? likedPostIds.has(detailModal.post.id) : false}
        onBookmarkToggle={handleBookmarkToggle}
        onOpenContact={handleOpenContact}
        onOpenShare={handleOpenShare}
        onOpenProfile={handleOpenProfile}
        currentUser={currentUser}
        activeReferral={activeReferral}
        onBuyListing={handleBuyListing}
        onDeletePost={handleDeletePost}
        onEditPost={handleOpenEditPost}
        onBoostPost={(post) => handleOpenBoost(post)}
        isGuest={isGuest}
        onRequireAuth={onRequireAuth}
      />
      )}

      {/* 4. Create / Post Listing Modal with Dynamic Category Creation & Auto-Channeling */}
      {isCreateOpen && (
      <CreatePostModal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingPost(null);
        }}
        currentUser={currentUser}
        onPublish={handlePublishListing}
        categories={allCategories}
        onAddCategory={handleAddCategory}
        editingPost={editingPost}
      />
      )}

      {/* 5. User Profile Modal (Opened by tapping any user's profile picture or card) */}
      {viewingProfile && (
      <UserProfileModal
        user={viewingProfile}
        isOpen={!!viewingProfile}
        onClose={() => setViewingProfile(null)}
        currentUser={currentUser}
        onUpdateUser={handleProfileEdit}
        onOpenContact={handleOpenContact}
        allPosts={posts}
        onOpenPost={handleOpenDetail}
        onOpenCreatePost={handleOpenCreatePost}
        onRateUser={handleRateUser}
        onDeleteReview={handleDeleteReview}
      />
      )}

      {/* 6. Side Menu (Settings shortcuts, AI Agents teaser, Sign Out) */}
      <SideMenu
        isOpen={isSideMenuOpen}
        onClose={() => setIsSideMenuOpen(false)}
        isGuest={isGuest}
        userName={currentUser.name}
        onOpenNotificationSettings={() => setIsNotificationSettingsOpen(true)}
        onOpenWallet={() => setIsWalletModalOpen(true)}
        onOpenAiAgents={() => setIsAiAgentsModalOpen(true)}
        onOpenProfile={() => handleSetActiveTab('profile')}
        userAvatar={currentUser.avatar}
        onSignOut={onSignOut}
        onRequireAuth={onRequireAuth}
        prioritySupportHref={!isGuest && currentUser.verified ? prioritySupportLink(currentUser) : undefined}
        onOpenAdmin={isAdmin ? () => setIsAdminConsoleOpen(true) : undefined}
      />

      {isNotificationSettingsOpen && (
      <NotificationSettingsModal
        isOpen={isNotificationSettingsOpen}
        onClose={() => setIsNotificationSettingsOpen(false)}
        emailNotificationsEnabled={emailNotificationsEnabled}
        onToggleEmailNotifications={handleToggleEmailNotifications}
      />
      )}

      {isWalletModalOpen && <WalletModal isOpen onClose={() => setIsWalletModalOpen(false)} />}
      {isAdminConsoleOpen && <AdminEscrowConsole onClose={() => setIsAdminConsoleOpen(false)} />}

      {isAiAgentsModalOpen && <AiAgentsModal isOpen onClose={() => setIsAiAgentsModalOpen(false)} />}

      {boostModal.isOpen && (
      <BoostListingModal
        isOpen={boostModal.isOpen}
        onClose={() => setBoostModal({ isOpen: false })}
        currentUser={currentUser}
        listings={userPosts}
        initialListingId={boostModal.listingId}
        onBoosted={handleBoosted}
        onOpenCreate={handleOpenCreatePost}
      />
      )}
      </Suspense>

      {actionError && (
        <div className="fixed bottom-24 md:bottom-16 left-1/2 -translate-x-1/2 z-[120] max-w-sm w-[calc(100%-2rem)] flex items-start space-x-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold shadow-lg">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}
    </div>
  );
}
