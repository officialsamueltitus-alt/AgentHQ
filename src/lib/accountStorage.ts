// Per-account local storage. Profile, notifications and settings are stored under a key
// that includes the signed-in account's uid, so two people using the same browser never
// see each other's profile, notifications or settings. Guests get a blank, unsaved profile.

import { AppNotification, PosterProfile } from '../types';
import { CURRENT_USER } from '../data/mockPosts';

export interface AuthIdentity {
  uid: string;
  name: string;
  email: string;
  businessName?: string;
}

const LEGACY_PROFILE_KEY = 'agenthq_user_v2';
const LEGACY_NOTIFICATIONS_KEY = 'agenthq_notifications_v1';
const LEGACY_EMAIL_PREF_KEY = 'agenthq_email_notifications_v1';

export const profileKey = (uid: string) => `agenthq_user_v3_${uid}`;
export const notificationsKey = (uid: string) => `agenthq_notifications_v2_${uid}`;
export const emailPrefKey = (uid: string) => `agenthq_email_notifications_v2_${uid}`;

// The profile id used to mark "my listings". Unique per account, so one account can't
// own (or delete) listings another account posted from the same browser.
export const profileIdFor = (auth: AuthIdentity | null) => (auth ? `user-${auth.uid}` : 'guest');

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function remove(...keys: string[]) {
  try {
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}

// Simple initials avatar, generated locally (no third-party image service).
export function initialsAvatar(name: string): string {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('') || '?';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#dc2626"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Arial,sans-serif" font-size="80" font-weight="700" fill="#fff">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function referralCodeFor(auth: AuthIdentity | null) {
  if (!auth) return '';
  const letters = (auth.name || 'USER').replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase() || 'USER';
  return `${letters}${auth.uid.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase()}`;
}

// A brand-new account starts with an empty profile of its own — no inherited reviews,
// ratings, socials, badges or tier.
export function freshProfile(auth: AuthIdentity | null): PosterProfile {
  const name = auth?.name || 'Guest';
  return {
    id: profileIdFor(auth),
    name,
    avatar: initialsAvatar(name),
    coverImage: '',
    headline: auth?.businessName || '',
    location: '',
    rating: 0,
    reviewCount: 0,
    verified: false,
    socials: {},
    reviews: [],
    tier: 0,
    referralsCount: 0,
    affiliateSalesCount: 0,
    referralCode: referralCodeFor(auth),
    authUid: auth?.uid,
    email: auth?.email || '',
    businessName: auth?.businessName || '',
  };
}

// Strips the demo account's data from a profile saved by an older version of the site,
// where every account started as a copy of the demo profile.
function scrubDemoData(profile: PosterProfile, auth: AuthIdentity): PosterProfile {
  const demo = CURRENT_USER;
  const demoReviewIds = new Set((demo.reviews || []).map((r) => r.id));
  const reviews = (profile.reviews || []).filter((r) => !demoReviewIds.has(r.id));
  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  const fresh = freshProfile(auth);
  return {
    ...profile,
    id: fresh.id,
    avatar: !profile.avatar || profile.avatar === demo.avatar ? fresh.avatar : profile.avatar,
    coverImage: profile.coverImage === demo.coverImage ? '' : profile.coverImage,
    headline: profile.headline === demo.headline ? fresh.headline : profile.headline,
    location: profile.location === demo.location ? '' : profile.location,
    socials: JSON.stringify(profile.socials) === JSON.stringify(demo.socials) ? {} : profile.socials,
    reviews,
    reviewCount: reviews.length,
    rating: reviews.length ? parseFloat((total / reviews.length).toFixed(1)) : 0,
    // The demo tick came pre-set; a paid one always has a plan.
    verified: Boolean(profile.verified && profile.verificationPlan),
    tier: 0, // re-earned from real activity by the app's tier check
    referralCode: profile.referralCode === demo.referralCode ? fresh.referralCode : profile.referralCode,
    referralsCount: profile.referralsCount === demo.referralsCount ? 0 : profile.referralsCount,
    affiliateSalesCount: profile.affiliateSalesCount === demo.affiliateSalesCount ? 0 : profile.affiliateSalesCount,
  };
}

// Notifications that were really about other people's listings (older versions put
// "X liked your listing" / "New booking" into the feed of the person who clicked).
const isAboutAnotherAccount = (n: AppNotification) =>
  n.id === 'notif-order-demo' || n.id.startsWith('notif-like-') || n.id.startsWith('notif-order-');

export function loadProfile(auth: AuthIdentity | null): PosterProfile {
  if (!auth) return freshProfile(null);
  const saved = read<PosterProfile>(profileKey(auth.uid));
  if (saved) return { ...saved, id: profileIdFor(auth) };

  // One-time migration of the old shared profile — only if it belonged to this account.
  const legacy = read<PosterProfile>(LEGACY_PROFILE_KEY);
  if (legacy && legacy.authUid === auth.uid) {
    const migrated = scrubDemoData(legacy, auth);
    const legacyNotifications = read<AppNotification[]>(LEGACY_NOTIFICATIONS_KEY);
    if (legacyNotifications) {
      write(notificationsKey(auth.uid), legacyNotifications.filter((n) => !isAboutAnotherAccount(n)));
    }
    const legacyPref = read<boolean>(LEGACY_EMAIL_PREF_KEY);
    if (legacyPref !== null) write(emailPrefKey(auth.uid), legacyPref);
    write(profileKey(auth.uid), migrated);
    remove(LEGACY_PROFILE_KEY, LEGACY_NOTIFICATIONS_KEY, LEGACY_EMAIL_PREF_KEY);
    return migrated;
  }
  return freshProfile(auth);
}

const WELCOME_NOTIFICATION: AppNotification = {
  id: 'notif-welcome',
  type: 'system',
  title: 'Competitive Role Tier System Live',
  message:
    'Every new user begins at Level 0: Unranked. Complete verified listings and earn client reviews to ascend to Tier 1 Vanguard and Tier 2 Titan (MAX)!',
  timestamp: 'Just now',
  read: false,
};

export function loadNotifications(auth: AuthIdentity | null): AppNotification[] {
  if (!auth) return [];
  const saved = read<AppNotification[]>(notificationsKey(auth.uid));
  return saved ? saved.filter((n) => !isAboutAnotherAccount(n)) : [WELCOME_NOTIFICATION];
}

export function loadEmailPreference(auth: AuthIdentity | null, serverValue?: boolean): boolean {
  if (typeof serverValue === 'boolean') return serverValue;
  if (!auth) return true;
  const saved = read<boolean>(emailPrefKey(auth.uid));
  return saved === null ? true : saved;
}
