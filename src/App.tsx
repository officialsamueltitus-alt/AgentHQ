import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Building2, 
  MapPin, 
  Search, 
  Plus, 
  TrendingUp,
  RefreshCw,
  Sparkles,
  CheckCircle,
  X
} from 'lucide-react';
import { Category, CategoryItem, ListingPost, PosterProfile, UserReview, AppNotification } from './types';
import { INITIAL_POSTS, CURRENT_USER } from './data/mockPosts';
import { DEFAULT_CATEGORIES } from './data/categories';
import { Header } from './components/Header';
import { PostCard } from './components/PostCard';
import { ContactMeModal } from './components/ContactMeModal';
import { ShareModal } from './components/ShareModal';
import { PostDetailModal } from './components/PostDetailModal';
import { CreatePostModal } from './components/CreatePostModal';
import { ProfileView } from './components/ProfileView';
import { ExploreView } from './components/ExploreView';
import { LikedView } from './components/LikedView';
import { PricingView } from './components/PricingView';
import { BottomNav } from './components/BottomNav';
import { SideMenu } from './components/SideMenu';
import { NotificationSettingsModal } from './components/NotificationSettingsModal';
import { AiAgentsModal } from './components/AiAgentsModal';
import { WalletModal } from './components/WalletModal';
import { UserProfileModal } from './components/UserProfileModal';
import { evaluateUserEligibleTier, TIER_DEFINITIONS } from './utils/tierSystem';
import { notifyByEmail, notifyOwner, setEmailNotificationPreference, deleteAccount as apiDeleteAccount, earnForPost, OwnerEvent } from './lib/api';

interface AppProps {
  authUser: { uid: string; name: string; email: string; businessName?: string } | null;
  onSignOut: () => void;
  onAccountDeleted: () => void;
  onRequireAuth: () => void;
}

export default function App({ authUser, onSignOut, onAccountDeleted, onRequireAuth }: AppProps) {
  const isGuest = !authUser;

  // Guards a gated action (contact, buy/book, copy referral link, post a listing) —
  // guests get redirected to sign up instead of performing the action.
  const requireAuthOrRun = (action: () => void) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    action();
  };

  // State with LocalStorage persistence
  const [posts, setPosts] = useState<ListingPost[]>(() => {
    try {
      const saved = localStorage.getItem('agenthq_posts_v2');
      if (saved) {
        const parsed: ListingPost[] = JSON.parse(saved);
        return parsed.map((p) => {
          if (p.poster.referralsCount === undefined) {
            const initial = INITIAL_POSTS.find((ip) => ip.poster.id === p.poster.id);
            return {
              ...p,
              poster: {
                ...p.poster,
                referralsCount: initial?.poster.referralsCount ?? 25,
                referralCode: initial?.poster.referralCode ?? `REF${p.poster.id.slice(-4).toUpperCase()}`,
                affiliateSalesCount: initial?.poster.affiliateSalesCount ?? 2,
                tier: initial?.poster.tier ?? 1,
              },
            };
          }
          return p;
        });
      }
    } catch {
      // ignore
    }
    return INITIAL_POSTS;
  });

  const [currentUser, setCurrentUser] = useState<PosterProfile>(() => {
    try {
      const saved = localStorage.getItem('agenthq_user_v2');
      if (saved) {
        const parsed: PosterProfile = JSON.parse(saved);
        if (parsed.referralsCount === undefined) {
          parsed.referralsCount = CURRENT_USER.referralsCount ?? 28;
          parsed.referralCode = CURRENT_USER.referralCode ?? 'ALEX28';
        }
        if (parsed.affiliateSalesCount === undefined) {
          parsed.affiliateSalesCount = CURRENT_USER.affiliateSalesCount ?? 4;
        }
        if (parsed.tier === undefined) {
          parsed.tier = CURRENT_USER.tier ?? 2;
        }
        return parsed;
      }
    } catch {
      // ignore
    }
    return CURRENT_USER;
  });

  // Sync real auth identity (name/email/business name) into the profile.
  // Everything else about the profile (avatar, tier, listings, socials) stays as the
  // existing mock/local profile system — only identity fields come from real auth.
  // Guests get a generic placeholder identity instead (no real auth uid/email).
  useEffect(() => {
    setCurrentUser((prev) => {
      const nextIdentity = authUser
        ? {
            authUid: authUser.uid,
            name: authUser.name,
            email: authUser.email,
            businessName: authUser.businessName || '',
          }
        : {
            authUid: undefined,
            name: 'Guest',
            email: '',
            businessName: '',
          };

      if (
        prev.authUid === nextIdentity.authUid &&
        prev.name === nextIdentity.name &&
        prev.email === nextIdentity.email &&
        prev.businessName === nextIdentity.businessName
      ) {
        return prev;
      }
      return { ...prev, ...nextIdentity };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser?.uid, authUser?.name, authUser?.email, authUser?.businessName]);

  // App Notifications state (tier upgrades, orders, verified status)
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem('agenthq_notifications_v1');
      if (saved) return JSON.parse(saved) as AppNotification[];
    } catch {
      // ignore
    }
    return [
      {
        id: 'notif-welcome',
        type: 'system',
        title: 'Competitive Role Tier System Live',
        message: 'Every new user begins at Level 0: Unranked. Complete verified listings and earn client reviews to ascend to Tier 1 Vanguard and Tier 2 Titan (MAX)!',
        timestamp: 'Just now',
        read: false,
      },
      {
        id: 'notif-order-demo',
        type: 'affiliate_sale',
        title: 'New Order / Booking Received!',
        message: 'A client booked your "Modern Luxury Salon & Barber Space". Check your messages or contact details to connect.',
        productTitle: 'Modern Luxury Salon & Barber Space',
        referrerName: 'Alex Vance',
        referrerId: 'user-alex',
        timestamp: '12m ago',
        read: false,
      },
    ];
  });

  const [activeReferral, setActiveReferral] = useState<{
    code: string;
    name: string;
    userId?: string;
  } | null>(null);

  // Adds a notification AND mirrors it by email (per-notification email is best-effort —
  // it never blocks or breaks the in-app notification itself if the email fails).
  // Pass { email: false } when the action sends its own, more specific email.
  const pushNotification = (notif: AppNotification, options: { email?: boolean } = {}) => {
    setNotifications((prev) => [notif, ...prev]);
    if (options.email !== false) {
      emailActivity(notif.title, notif.message, notif.type);
    }
  };

  // Emails the signed-in user about something they did on their account. A dedupeKey
  // stops repeat clicks (e.g. reopening the same contact card) from sending a burst of
  // identical emails.
  const recentActivityEmails = useRef<Map<string, number>>(new Map());
  const emailActivity = (title: string, message: string, category?: string, dedupeKey?: string) => {
    if (isGuest || !emailNotificationsEnabled) return;
    if (dedupeKey) {
      const last = recentActivityEmails.current.get(dedupeKey);
      if (last && Date.now() - last < 10 * 60 * 1000) return;
      recentActivityEmails.current.set(dedupeKey, Date.now());
    }
    notifyByEmail({ title, message, category }).catch(() => {});
  };

  // Emails the OWNER of a listing/profile about something the signed-in user did to it.
  // Only works for profiles linked to a real account (authUid); the backend skips owners
  // who turned email notifications off, and never emails you about your own listings.
  const emailOwner = (owner: PosterProfile | undefined, event: OwnerEvent, listingTitle?: string, rating?: number) => {
    if (isGuest || !owner?.authUid || owner.authUid === authUser?.uid) return;
    notifyOwner({ ownerUid: owner.authUid, event, listingTitle, rating }).catch(() => {});
  };

  const [categories, setCategories] = useState<CategoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('agenthq_categories_v2');
      if (saved) return JSON.parse(saved) as CategoryItem[];
    } catch {
      // ignore
    }
    return DEFAULT_CATEGORIES;
  });

  const [activeTab, setActiveTab] = useState<'feed' | 'explore' | 'pricing' | 'liked' | 'profile'>('feed');
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isAiAgentsModalOpen, setIsAiAgentsModalOpen] = useState(false);
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('agenthq_email_notifications_v1');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('agenthq_email_notifications_v1', String(emailNotificationsEnabled));
    } catch {
      // ignore
    }
  }, [emailNotificationsEnabled]);

  // Keep the backend's copy of this preference in sync, so emails triggered by OTHER
  // people (likes, bookings, reviews on your listings) respect it too.
  useEffect(() => {
    if (!isGuest) setEmailNotificationPreference(emailNotificationsEnabled);
  }, [emailNotificationsEnabled, isGuest, authUser?.uid]);
  const handleSetActiveTab = (tab: 'feed' | 'explore' | 'pricing' | 'liked' | 'profile') => {
    if (tab === 'profile' && isGuest) {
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
  const handleOpenCreatePost = () => requireAuthOrRun(() => setIsCreateOpen(true));

  // Save to localStorage when state changes
  useEffect(() => {
    try {
      localStorage.setItem('agenthq_posts_v2', JSON.stringify(posts));
    } catch {
      // ignore
    }
  }, [posts]);

  useEffect(() => {
    try {
      localStorage.setItem('agenthq_user_v2', JSON.stringify(currentUser));
    } catch {
      // ignore
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem('agenthq_categories_v2', JSON.stringify(categories));
    } catch {
      // ignore
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem('agenthq_notifications_v1', JSON.stringify(notifications));
    } catch {
      // ignore
    }
  }, [notifications]);

  // Deep linking support & Affiliate Referral Parsing (?post=<id>&ref=...&refName=...&refUserId=...)
  useEffect(() => {
    const handleUrlQuery = () => {
      const params = new URLSearchParams(window.location.search);
      const targetPostId = params.get('post');
      if (targetPostId) {
        const found = posts.find((p) => p.id === targetPostId);
        if (found) {
          setDetailModal({ isOpen: true, post: found });
        }
      }
      const ref = params.get('ref');
      const refName = params.get('refName');
      const refUserId = params.get('refUserId');
      if (ref) {
        setActiveReferral({
          code: ref,
          name: refName || 'Affiliate Partner',
          userId: refUserId || undefined,
        });
      }
    };

    handleUrlQuery();
    window.addEventListener('popstate', handleUrlQuery);
    return () => window.removeEventListener('popstate', handleUrlQuery);
  }, [posts]);

  // Whenever switching to another page/tab, start that page from the top
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const viewport = document.getElementById('app-viewport-wrapper');
    if (viewport) viewport.scrollTop = 0;
    const main = document.querySelector('main');
    if (main) main.scrollTop = 0;
  }, [activeTab]);

  // Global button click listener: triggers red light flash around buttons on all site pages
  useEffect(() => {
    const handleButtonClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest('button, [role="button"], a.cursor-pointer, .cursor-pointer');
      if (target && target instanceof HTMLElement) {
        target.classList.remove('btn-clicked-flash');
        // Force reflow
        void target.offsetWidth;
        target.classList.add('btn-clicked-flash');
        setTimeout(() => {
          target.classList.remove('btn-clicked-flash');
        }, 550);
      }
    };

    document.addEventListener('click', handleButtonClick, true);
    return () => document.removeEventListener('click', handleButtonClick, true);
  }, []);

  // Delete a listing (owner only — enforced by UI, but double-check here too)
  const handleDeletePost = (postId: string) => {
    const deleted = posts.find((p) => p.id === postId);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (deleted) {
      emailActivity('Listing deleted', `Your listing "${deleted.title}" was deleted from AgentHQ.`, 'listing');
    }

    if (detailModal.post?.id === postId) {
      setDetailModal({ isOpen: false, post: null });
      const url = new URL(window.location.href);
      url.searchParams.delete('post');
      window.history.pushState({}, '', url.toString());
    }
  };

  // Permanently deletes the logged-in user's account (their record in Firestore, via the
  // backend), and wipes their locally-stored app data (listings, profile cache, notifications).
  const handleDeleteAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    if (isGuest) {
      return { ok: false, error: 'You need to be logged in to delete your account.' };
    }

    const result = await apiDeleteAccount();
    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    // Remove this account's own listings from the local marketplace data
    setPosts((prev) => prev.filter((p) => p.poster.id !== currentUser.id));
    setNotifications([]);
    try {
      localStorage.removeItem('agenthq_user_v2');
      localStorage.removeItem('agenthq_notifications_v1');
    } catch {
      // ignore
    }
    onAccountDeleted(); // go straight to the signup screen, per the deletion flow

    return { ok: true };
  };

  // Bookmark Toggle — this is the private "save for later" list (was previously misused
  // as "like"). Persisted per listing, only visible to the person who saved it.
  const handleBookmarkToggle = (postId: string) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    const target = posts.find((p) => p.id === postId) || (detailModal.post?.id === postId ? detailModal.post : undefined);
    setPosts((prevPosts) =>
      prevPosts.map((post) => (post.id === postId ? { ...post, isBookmarked: !post.isBookmarked } : post))
    );
    if (target && !target.isBookmarked) {
      emailActivity('Listing saved', `You saved "${target.title}" to your list.`, 'bookmark', `save-${postId}`);
    }

    if (detailModal.post?.id === postId) {
      setDetailModal((prev) => (prev.post ? { ...prev, post: { ...prev.post, isBookmarked: !prev.post.isBookmarked } } : prev));
    }
  };

  // Tracks which posts THIS browser/account has liked — purely so the heart can show as
  // "liked" and so clicking repeatedly doesn't keep incrementing the count or re-notifying
  // the poster. This is NOT a saved/liked list feature — nothing else reads it.
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('agenthq_liked_ids_v1');
      if (saved) return new Set(JSON.parse(saved) as string[]);
    } catch {
      // ignore
    }
    return new Set();
  });

  useEffect(() => {
    try {
      localStorage.setItem('agenthq_liked_ids_v1', JSON.stringify(Array.from(likedPostIds)));
    } catch {
      // ignore
    }
  }, [likedPostIds]);

  // Like button — no longer saves anything to a personal "Liked" list. It just bumps the
  // public like count once and lets the poster know someone liked their listing. Liking is
  // one-way (no unlike) and idempotent — clicking again after you've already liked does
  // nothing, so the count can't be inflated and the poster isn't notified twice.
  const handleLikeNotify = (postId: string) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }

    const alreadyLiked = likedPostIds.has(postId);

    setLikedPostIds((prev) => {
      const next = new Set(prev);
      if (alreadyLiked) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      return next;
    });

    const delta = alreadyLiked ? -1 : 1;
    setPosts((prevPosts) =>
      prevPosts.map((post) => (post.id === postId ? { ...post, likesCount: Math.max(0, post.likesCount + delta) } : post))
    );
    if (detailModal.post?.id === postId) {
      setDetailModal((prev) =>
        prev.post ? { ...prev, post: { ...prev.post, likesCount: Math.max(0, prev.post.likesCount + delta) } } : prev
      );
    }

    if (alreadyLiked) return; // unliking never sends a notification

    const post = posts.find((p) => p.id === postId) || detailModal.post;
    if (!post || post.poster.id === currentUser.id) return; // don't notify yourself

    const likeNotif: AppNotification = {
      id: `notif-like-${postId}-${Date.now()}`,
      type: 'lead',
      title: 'New Like on Your Listing!',
      message: `${currentUser.name || 'Someone'} liked your listing "${post.title}".`,
      productTitle: post.title,
      productId: post.id,
      productOwnerId: post.poster.id,
      timestamp: 'Just now',
      read: false,
    };
    pushNotification(likeNotif, { email: false });
    emailActivity('You liked a listing', `You liked "${post.title}" by ${post.poster.name}.`, 'like', `like-${postId}`);
    emailOwner(post.poster, 'like', post.title);
  };

  // Open Contact Me Modal
  const handleOpenContact = (posterOrPost: PosterProfile | ListingPost, title?: string) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    const contactOwner = 'poster' in posterOrPost ? posterOrPost.poster : posterOrPost;
    const contactTitle = 'poster' in posterOrPost ? posterOrPost.title : title;
    if (contactOwner.id !== currentUser.id) {
      emailActivity(
        'You requested contact details',
        `You opened ${contactOwner.name}'s contact details${contactTitle ? ` about "${contactTitle}"` : ''}.`,
        'contact',
        `contact-${contactOwner.id}-${contactTitle || ''}`
      );
      emailOwner(contactOwner, 'contact', contactTitle);
    }
    if ('poster' in posterOrPost) {
      setContactModal({
        isOpen: true,
        poster: posterOrPost.poster,
        postTitle: posterOrPost.title,
      });
    } else {
      setContactModal({
        isOpen: true,
        poster: posterOrPost,
        postTitle: title,
      });
    }
  };

  // Called by the share modal once a link is actually copied or shared.
  const handleShared = (post: ListingPost, method: string) => {
    emailActivity('You shared a listing', `You shared "${post.title}" via ${method}.`, 'share', `share-${post.id}-${method}`);
    emailOwner(post.poster, 'share', post.title);
  };

  // Open Share Modal
  const handleOpenShare = (post: ListingPost) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    setShareModal({ isOpen: true, post });
  };

  // Open Post Detail Modal & update query param smoothly
  const handleOpenDetail = (post: ListingPost) => {
    setDetailModal({ isOpen: true, post });
    const url = new URL(window.location.href);
    url.searchParams.set('post', post.id);
    window.history.pushState({}, '', url.toString());
  };

  // Close Detail Modal & clean query param smoothly
  const handleCloseDetail = () => {
    setDetailModal({ isOpen: false, post: null });
    const url = new URL(window.location.href);
    url.searchParams.delete('post');
    window.history.pushState({}, '', url.toString());
  };

  // Add new post and evaluate role progression
  const handleAddPost = (newPost: ListingPost) => {
    const updatedPosts = [newPost, ...posts];
    setPosts(updatedPosts);
    const userPostsCount = updatedPosts.filter((p) => p.poster.id === currentUser.id).length;
    checkAndApplyTierUpgrade(currentUser, userPostsCount, 'Task completed: Listing published!');

    if (!isGuest) {
      earnForPost(newPost.id, newPost.title).catch(() => {});
      pushNotification(
        {
          id: `notif-wallet-earn-${newPost.id}`,
          type: 'system',
          title: 'You earned ₦50!',
          message: `Publishing "${newPost.title}" added ₦50 to your AgentHQ wallet.`,
          timestamp: 'Just now',
          read: false,
        },
        { email: false }
      );
      emailActivity(
        'Your listing is live',
        `"${newPost.title}" is now published on AgentHQ${newPost.location ? ` in ${newPost.location}` : ''}. ₦50 was added to your wallet.`,
        'listing'
      );
    }

    setActiveTab('feed');
  };

  // Handle Listing Booking / Order Purchase: notifies product owner
  const handleBuyListing = (
    post: ListingPost,
    buyer?: { code?: string; name: string; userId?: string }
  ) => {
    if (isGuest) {
      onRequireAuth();
      return;
    }
    const buyerName = buyer?.name || currentUser.name || 'Verified Client';

    // Alert the user who owns the product that someone booked their listing
    const ownerNotification: AppNotification = {
      id: `notif-order-${Date.now()}`,
      type: 'lead',
      title: 'New Order / Booking Received!',
      message: `${buyerName} bought/booked your listing "${post.title}". Check your communication channels to finalize details.`,
      productTitle: post.title,
      timestamp: 'Just now',
      read: false,
    };

    pushNotification(ownerNotification, { email: false });
    emailActivity(
      'Booking / order placed',
      `You bought/booked "${post.title}" from ${post.poster.name}. They've been notified and will reach out to finalize details.`,
      'booking'
    );
    emailOwner(post.poster, 'booking', post.title);
  };

  // Trigger booking confirmation from ShareModal
  const handleSimulateAffiliatePurchase = (
    post: ListingPost,
    ref: { code: string; name: string; userId?: string }
  ) => {
    handleBuyListing(post, ref);
  };

  // Simulate task progression or zero role reset
  const handleSimulateTask = (taskType: 'listing' | 'affiliate_sale' | 'reset_zero') => {
    if (taskType === 'listing') {
      const userPostsCount = posts.filter((p) => p.poster.id === currentUser.id).length + 1;
      const updatedUser: PosterProfile = { ...currentUser };
      const newTier = evaluateUserEligibleTier(updatedUser, userPostsCount);
      const oldTier = (currentUser.tier ?? 0) as 0 | 1 | 2;
      updatedUser.tier = newTier;
      handleUpdateUser(updatedUser);

      if (newTier > oldTier) {
        const tierDef = TIER_DEFINITIONS[newTier];
        const upgradeNotif: AppNotification = {
          id: `notif-tier-task-${Date.now()}`,
          type: 'tier_upgrade',
          title: `Role Tier Upgraded to ${tierDef.badge}!`,
          message: `Verified listing published! Promoted to ${tierDef.title}.`,
          timestamp: 'Just now',
          read: false,
        };
        pushNotification(upgradeNotif);
      }
    } else if (taskType === 'reset_zero') {
      // Reset user to Level 0: Unranked
      const resetUser: PosterProfile = {
        ...currentUser,
        tier: 0,
      };
      handleUpdateUser(resetUser);
      const resetNotif: AppNotification = {
        id: `notif-reset-${Date.now()}`,
        type: 'system',
        title: 'Role Reset to Level 0: Unranked',
        message: 'Account reset to starting Zero Role. Post listings and gain client reviews to ascend to Tier 1 Vanguard and Tier 2 Titan.',
        timestamp: 'Just now',
        read: false,
      };
      pushNotification(resetNotif);
    }
  };

  const handleClearNotifications = () => {
    setNotifications([]);
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  // Add dynamic category
  const handleAddCategory = (newCategory: CategoryItem) => {
    setCategories((prev) => {
      if (prev.some((c) => c.id === newCategory.id)) return prev;
      return [...prev, newCategory];
    });
  };

  // Update current user & propagate to authored posts
  const handleUpdateUser = (updated: PosterProfile) => {
    if (updated.id !== currentUser.id) {
      // Never let a call meant for someone else's profile (e.g. leaving a review on
      // another user) overwrite the logged-in user's own identity.
      console.warn('handleUpdateUser ignored an update for a profile that is not the current user.');
      return;
    }
    setCurrentUser(updated);
    setPosts((prev) =>
      prev.map((p) => {
        if (p.poster.id === updated.id) {
          return { ...p, poster: updated };
        }
        return p;
      })
    );
    if (viewingProfile && viewingProfile.id === updated.id) {
      setViewingProfile(updated);
    }
  };

  // Profile changes the user makes themselves (photo, cover, details) — emails them a
  // record of what changed. Internal updates (tiers, ratings) go through handleUpdateUser.
  const handleProfileEdit = (updated: PosterProfile) => {
    const before = currentUser;
    handleUpdateUser(updated);
    if (updated.id !== before.id) return;
    if (updated.avatar !== before.avatar) {
      emailActivity('Profile picture updated', 'Your AgentHQ profile picture was changed.', 'profile');
    } else if (updated.coverImage !== before.coverImage) {
      emailActivity('Cover image updated', 'Your AgentHQ profile cover image was changed.', 'profile');
    } else if (updated.verified === before.verified) {
      emailActivity('Profile details updated', 'Your AgentHQ profile details were updated.', 'profile');
    }
  };

  // Re-checks tier eligibility for the given user snapshot and, if a new tier has been
  // unlocked, saves it and fires the upgrade notification. Called after ANY activity that
  // could unlock a tier — publishing a listing, receiving a review, or activating
  // verification — not just listings, so progression works no matter which task got a
  // user across the line.
  const checkAndApplyTierUpgrade = (userSnapshot: PosterProfile, postsCount: number, reasonMessage: string) => {
    const oldTier = (userSnapshot.tier ?? 0) as 0 | 1 | 2;
    const newTier = evaluateUserEligibleTier(userSnapshot, postsCount);

    if (newTier > oldTier) {
      const tierDef = TIER_DEFINITIONS[newTier];
      handleUpdateUser({ ...userSnapshot, tier: newTier });
      const upgradeNotif: AppNotification = {
        id: `notif-tier-${Date.now()}`,
        type: 'tier_upgrade',
        title: `Role Tier Upgraded to ${tierDef.badge}!`,
        message: `${reasonMessage} You have advanced to ${tierDef.title}.`,
        timestamp: 'Just now',
        read: false,
      };
      pushNotification(upgradeNotif);
    }
  };

  // Handle rating a user
  const handleRateUser = (userId: string, rating: number, comment: string, reviewerName: string, authorId?: string) => {
    // Find the target's current reviews (checking posts/viewingProfile/currentUser,
    // whichever currently holds the freshest copy of that profile) to enforce one
    // review per reviewer, defensively, even if the UI-level check was bypassed.
    const targetProfile =
      currentUser.id === userId
        ? currentUser
        : viewingProfile && viewingProfile.id === userId
        ? viewingProfile
        : posts.find((p) => p.poster.id === userId)?.poster;

    if (authorId && targetProfile?.reviews?.some((r) => r.authorId === authorId)) {
      return; // Already reviewed — silently no-op (UI already blocks this and shows a message)
    }

    if (targetProfile && targetProfile.id !== currentUser.id) {
      emailActivity('You left a review', `You gave ${targetProfile.name} a ${rating}-star review.`, 'review');
      emailOwner(targetProfile, 'review', undefined, rating);
    }

    const newReview: UserReview = {
      id: `rev-${Date.now()}`,
      authorId,
      authorName: reviewerName || 'Verified Client',
      authorAvatar: currentUser.avatar,
      rating,
      comment,
      date: 'Just now',
    };

    const updateProfileRating = (p: PosterProfile): PosterProfile => {
      const existingReviews = p.reviews || [];
      const updatedReviews = [newReview, ...existingReviews];
      const totalScore = updatedReviews.reduce((sum, r) => sum + r.rating, 0);
      const updatedAverage = parseFloat((totalScore / updatedReviews.length).toFixed(1));
      return {
        ...p,
        rating: updatedAverage,
        reviewCount: updatedReviews.length,
        reviews: updatedReviews,
      };
    };

    if (currentUser.id === userId) {
      const updatedSelf = updateProfileRating(currentUser);
      handleUpdateUser(updatedSelf);
      const selfPostsCount = posts.filter((p) => p.poster.id === currentUser.id).length;
      checkAndApplyTierUpgrade(updatedSelf, selfPostsCount, 'New client review received!');
    }

    setPosts((prev) =>
      prev.map((p) => {
        if (p.poster.id === userId) {
          return {
            ...p,
            poster: updateProfileRating(p.poster),
          };
        }
        return p;
      })
    );

    if (viewingProfile && viewingProfile.id === userId) {
      setViewingProfile((prev) => prev ? updateProfileRating(prev) : null);
    }
  };

  // Delete a review the current user authored, from whichever profile it lives on
  const handleDeleteReview = (userId: string, reviewId: string) => {
    emailActivity('Review deleted', 'A review you wrote on AgentHQ was deleted.', 'review');
    const removeReview = (p: PosterProfile): PosterProfile => {
      const updatedReviews = (p.reviews || []).filter((r) => r.id !== reviewId);
      const totalScore = updatedReviews.reduce((sum, r) => sum + r.rating, 0);
      const updatedAverage = updatedReviews.length
        ? parseFloat((totalScore / updatedReviews.length).toFixed(1))
        : 0;
      return {
        ...p,
        rating: updatedAverage,
        reviewCount: updatedReviews.length,
        reviews: updatedReviews,
      };
    };

    if (currentUser.id === userId) {
      handleUpdateUser(removeReview(currentUser));
    }

    setPosts((prev) =>
      prev.map((p) => (p.poster.id === userId ? { ...p, poster: removeReview(p.poster) } : p))
    );

    if (viewingProfile && viewingProfile.id === userId) {
      setViewingProfile((prev) => (prev ? removeReview(prev) : null));
    }
  };

  // Handle activating Verified Credibility Tick
  const handleActivateVerification = (plan: 'monthly' | 'yearly') => {
    const updatedUser: PosterProfile = {
      ...currentUser,
      verified: true,
      verificationPlan: plan,
      verificationExpiry: plan === 'yearly' ? '1 year from today' : '30 days from today',
    };
    handleUpdateUser(updatedUser);

    const planLabel = plan === 'yearly' ? 'Yearly (₦5,520/yr, -8% OFF)' : 'Monthly (₦500/mo)';
    const notif: AppNotification = {
      id: `notif-verified-${Date.now()}`,
      type: 'system',
      title: 'Verified Credibility Tick Activated!',
      message: `Your verified credibility checkmark is now active across all your listings and profile header with the ${planLabel}.`,
      timestamp: 'Just now',
      read: false,
    };
    pushNotification(notif);

    const ownPostsCount = posts.filter((p) => p.poster.id === currentUser.id).length;
    checkAndApplyTierUpgrade(updatedUser, ownPostsCount, 'Verification activated!');
  };

  // Cancel the Verified Tick subscription — removes the badge immediately.
  // (Note: this doesn't call Paystack, since AgentHQ charges are one-off payments per
  // period, not an auto-recurring Paystack subscription — there's nothing to cancel on
  // Paystack's side. This just stops the badge from showing.)
  const handleCancelVerification = () => {
    const updatedUser: PosterProfile = {
      ...currentUser,
      verified: false,
      verificationPlan: undefined,
      verificationExpiry: undefined,
    };
    handleUpdateUser(updatedUser);

    const notif: AppNotification = {
      id: `notif-verification-cancelled-${Date.now()}`,
      type: 'system',
      title: 'Verified Tick Cancelled',
      message: 'Your Verified credibility badge has been removed. You can re-subscribe anytime from the Pricing page.',
      timestamp: 'Just now',
      read: false,
    };
    pushNotification(notif);
  };

  // Open any user's profile
  const handleOpenProfile = (poster: PosterProfile) => {
    // If the user clicked their own profile picture, navigate directly to Profile tab
    if (poster.id === currentUser.id) {
      handleSetActiveTab('profile');
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } else {
      // Find latest profile data from posts if available
      const latestPost = posts.find((p) => p.poster.id === poster.id);
      const targetPoster = latestPost ? { ...latestPost.poster } : { ...poster };
      if (targetPoster.referralsCount === undefined) {
        const initial = INITIAL_POSTS.find((ip) => ip.poster.id === targetPoster.id);
        targetPoster.referralsCount = initial?.poster.referralsCount ?? 26;
        targetPoster.referralCode = initial?.poster.referralCode ?? `REF${targetPoster.id.slice(-4).toUpperCase()}`;
      }
      setViewingProfile(targetPoster);
    }
  };

  // Filtered Posts for the Feed
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      // Category filter
      if (selectedCategory !== 'all' && post.category !== selectedCategory) {
        return false;
      }

      // Type filter
      if (typeFilter !== 'all' && post.type.toLowerCase() !== typeFilter.toLowerCase()) {
        return false;
      }

      // Search query across multiple fields
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = post.title.toLowerCase().includes(q);
        const matchesDesc = post.description.toLowerCase().includes(q);
        const matchesLocation = post.location.toLowerCase().includes(q) || post.neighborhood.toLowerCase().includes(q);
        const matchesPoster = post.poster.name.toLowerCase().includes(q);
        const matchesCategory = post.category.toLowerCase().includes(q);
        const matchesFeatures = post.features.some((f) => f.toLowerCase().includes(q));

        if (!matchesTitle && !matchesDesc && !matchesLocation && !matchesPoster && !matchesCategory && !matchesFeatures) {
          return false;
        }
      }

      return true;
    });
  }, [posts, selectedCategory, typeFilter, searchQuery]);

  const bookmarkedPosts = useMemo(() => posts.filter((p) => p.isBookmarked), [posts]);
  const userPosts = useMemo(() => posts.filter((p) => p.poster.id === currentUser.id), [posts, currentUser]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-rose-50/20 to-slate-100 flex flex-col selection:bg-red-500 selection:text-white w-full relative overflow-x-hidden">
      {/* Ambient background light orbs — absolute (not fixed) and lighter blur so they paint once
          instead of forcing the GPU to recomposite a blurred layer on every scroll frame */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-red-400/10 rounded-full blur-2xl pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 left-10 w-80 h-80 bg-rose-400/10 rounded-full blur-2xl pointer-events-none -z-10" />

      {/* Responsive App Viewport Container: Full screen width on desktop */}
      <div 
        id="app-viewport-wrapper"
        className="w-full min-h-screen flex flex-col relative"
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
          categories={categories}
          postsCount={filteredPosts.length}
          activeTab={activeTab}
          setActiveTab={handleSetActiveTab}
          currentUser={currentUser}
          likedCount={bookmarkedPosts.length}
          notifications={notifications}
          onClearNotifications={handleClearNotifications}
          onMarkAllAsRead={handleMarkAllAsRead}
          onMarkNotificationRead={handleMarkNotificationRead}
          onHeightChange={setHeaderHeight}
          onOpenSideMenu={() => setIsSideMenuOpen(true)}
        />

        {/* Main Content Area: Responsive container up to max-w-7xl on desktop */}
        <main
          className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 pb-24 md:pb-12"
          style={{ paddingTop: headerHeight ? headerHeight + 20 : undefined }}
        >
          {/* Active Tab Routing */}
          {activeTab === 'feed' && (
            <div id="feed-view-container" className="space-y-5">
              {/* Secondary Sub-filters Bar (Translucent Glass Form) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl shadow-xs">
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-slate-600 font-medium">
                  <TrendingUp className="w-4 h-4 text-red-600 shrink-0" />
                  <span className="font-black text-slate-900">{filteredPosts.length}</span>
                  <span>available verified listings</span>
                  {selectedCategory !== 'all' && (
                    <span className="text-xs glass-pill text-red-700 font-bold px-2 py-0.5 rounded-lg border border-red-200/60">
                      Category: {selectedCategory}
                    </span>
                  )}
                </div>

                {/* Type Filter Pills in Glass Form */}
                <div className="flex items-center space-x-1.5 glass-panel-subtle p-1 rounded-xl sm:rounded-2xl overflow-x-auto no-scrollbar">
                  {['all', 'Let', 'Rent', 'Hire', 'Solution'].map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTypeFilter(item)}
                      className={`px-3 py-1.5 rounded-lg sm:rounded-xl text-xs font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
                        typeFilter.toLowerCase() === item.toLowerCase()
                          ? 'glass-button-primary shadow-xs'
                          : 'glass-button text-slate-600 hover:text-red-600'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feed Items: Single column on mobile, 2 columns on tablet/desktop, 3 columns on wide screens */}
              {filteredPosts.length === 0 ? (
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      hasLiked={likedPostIds.has(post.id)}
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
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'liked' && (
            <LikedView
              likedPosts={bookmarkedPosts}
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
              userPosts={userPosts}
              onOpenPost={handleOpenDetail}
              onDeletePost={handleDeletePost}
              onOpenCreatePost={handleOpenCreatePost}
              onSignOut={onSignOut}
              onDeleteAccount={handleDeleteAccount}
              onCancelVerification={handleCancelVerification}
              onRateUser={handleRateUser}
              onDeleteReview={handleDeleteReview}
              notifications={notifications}
              onSimulateTask={handleSimulateTask}
            />
          )}
        </main>

        {/* Sleek Mobile Bottom Navigation */}
        <BottomNav
          activeTab={activeTab}
          setActiveTab={handleSetActiveTab}
          onOpenCreate={handleOpenCreatePost}
          likedCount={bookmarkedPosts.length}
          currentUser={currentUser}
        />
      </div>

      {/* Popout Modals */}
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
        isGuest={isGuest}
        onRequireAuth={onRequireAuth}
      />

      {/* 4. Create / Post Listing Modal with Dynamic Category Creation & Auto-Channeling */}
      <CreatePostModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        currentUser={currentUser}
        onAddPost={handleAddPost}
        categories={categories}
        onAddCategory={handleAddCategory}
      />

      {/* 5. User Profile Modal (Opened by tapping any user's profile picture or card) */}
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
        onSimulateTask={handleSimulateTask}
      />

      {/* 6. Side Menu (Settings shortcuts, AI Agents teaser, Sign Out) */}
      <SideMenu
        isOpen={isSideMenuOpen}
        onClose={() => setIsSideMenuOpen(false)}
        isGuest={isGuest}
        userName={currentUser.name}
        onOpenNotificationSettings={() => setIsNotificationSettingsOpen(true)}
        onOpenWallet={() => setIsWalletModalOpen(true)}
        onOpenAiAgents={() => setIsAiAgentsModalOpen(true)}
        onSignOut={onSignOut}
        onRequireAuth={onRequireAuth}
      />

      <NotificationSettingsModal
        isOpen={isNotificationSettingsOpen}
        onClose={() => setIsNotificationSettingsOpen(false)}
        emailNotificationsEnabled={emailNotificationsEnabled}
        onToggleEmailNotifications={setEmailNotificationsEnabled}
      />

      <WalletModal isOpen={isWalletModalOpen} onClose={() => setIsWalletModalOpen(false)} />

      <AiAgentsModal isOpen={isAiAgentsModalOpen} onClose={() => setIsAiAgentsModalOpen(false)} />
    </div>
  );
}
