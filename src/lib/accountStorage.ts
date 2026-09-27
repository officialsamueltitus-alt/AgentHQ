// Profile helpers. All real account data (profile, listings, notifications) lives on the
// backend; this only builds the placeholder profile shown before it loads (or to guests)
// and cleans up data older versions of the site kept in the browser.

import { PosterProfile } from '../types';

export interface AuthIdentity {
  uid: string;
  name: string;
  email: string;
  businessName?: string;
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

// A blank profile: the signed-in account's own (until the server copy loads), or a guest.
export function freshProfile(auth: AuthIdentity | null): PosterProfile {
  const name = auth?.name || 'Guest';
  return {
    id: auth ? auth.uid : 'guest',
    name,
    avatar: '',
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
    referralCode: '',
    authUid: auth?.uid,
    email: auth?.email || '',
    businessName: auth?.businessName || '',
  };
}

// Older versions stored demo listings, profiles and notifications in the browser.
// Everything is on the server now, so remove those leftovers once.
export function clearLegacyLocalData() {
  try {
    const stale = Object.keys(localStorage).filter((k) =>
      /^agenthq_(posts_v\d|user_v\d|notifications_v\d|liked_ids_v\d|categories_v\d|email_notifications_v\d)/.test(k)
    );
    stale.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
