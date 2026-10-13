// Client for the AgentsHQ backend. Everything on the site — accounts, profiles, listings,
// likes, saves, bookings, reviews, notifications — is real data stored by the backend.

import type { AppNotification, ListingPost, PosterProfile, UserReview } from '../types';
import { initialsAvatar } from './accountStorage';

export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || '';
const TOKEN_KEY = 'agenthq_session_token';

export interface UserRecord {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  businessName?: string;
  verified: boolean;
  verificationMethod?: 'email' | 'sms';
  authProvider: 'password' | 'google';
  emailNotifications?: boolean;
  profile?: PosterProfile;
}

// The /admin panel runs on its own page and swaps in its admin session token here, so shared
// API helpers (e.g. the escrow console) authenticate as the admin there — never in the main app.
let tokenOverride: string | null = null;
export function setApiTokenOverride(token: string | null) {
  tokenOverride = token;
}

export function getToken(): string | null {
  if (tokenOverride) return tokenOverride;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // ignore
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export async function apiCall(
  path: string,
  options: { method?: string; body?: Record<string, unknown> | unknown; auth?: boolean } = {},
  timeoutMs = 30000
) {
  if (!BACKEND_URL) {
    return { ok: false, error: 'Backend is not configured yet. Set VITE_BACKEND_URL to enable this.' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.auth !== false) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      method: options.method || (options.body ? 'POST' : 'GET'),
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'The server took too long to respond. Please check your connection and try again.',
      };
    }
    return { ok: false, error: 'Could not reach the backend. Check that VITE_BACKEND_URL is set correctly and the backend service is running.' };
  }
}

export interface SignUpDetails {
  name: string;
  email: string;
  phone?: string;
  password: string;
  businessName?: string;
  verificationMethod: 'email' | 'sms';
}

export async function signUpWithEmail(details: SignUpDetails) {
  const result = await apiCall('/api/auth/signup', { body: { ...details }, auth: false });
  if (result.ok && result.token) setToken(result.token);
  return result;
}

export async function signInWithEmail(email: string, password: string) {
  const result = await apiCall('/api/auth/login', { body: { email, password }, auth: false });
  if (result.ok && result.token) setToken(result.token);
  return result;
}

export async function signInWithGoogleCredential(credential: string) {
  const result = await apiCall('/api/auth/google', { body: { credential }, auth: false });
  if (result.ok && result.token) setToken(result.token);
  return result;
}

export async function sendOtp(method?: 'sms' | 'email') {
  return apiCall('/api/auth/otp/send', { body: method ? { method } : {} });
}

export async function verifyOtp(code: string) {
  return apiCall('/api/auth/otp/verify', { body: { code } });
}

export async function getCurrentUser(): Promise<{ ok: boolean; user?: UserRecord; error?: string }> {
  if (!getToken()) return { ok: false, error: 'Not signed in.' };
  return apiCall('/api/auth/me', { method: 'GET' });
}

export function signOut() {
  // Tell the backend first (it emails a sign-out notice). apiCall reads the token
  // synchronously, so clearing it right after is safe; the request is best-effort.
  if (getToken()) {
    apiCall('/api/auth/logout', { body: {} }, 15000).catch(() => {});
  }
  clearToken();
}

export async function deleteAccount() {
  const result = await apiCall('/api/auth/delete-account', { body: {} });
  if (result.ok) clearToken();
  return result;
}

export async function setEmailNotificationPreference(enabled: boolean) {
  try {
    await apiCall('/api/notify/preferences', { body: { emailNotifications: enabled } });
  } catch {
    // best-effort
  }
}

// --- Password reset (no session needed) ---

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; message?: string; error?: string }> {
  return apiCall('/api/auth/password/forgot', { body: { email }, auth: false });
}

export async function verifyPasswordReset(
  details: { email: string; code: string } | { token: string }
): Promise<{ ok: boolean; resetToken?: string; error?: string }> {
  return apiCall('/api/auth/password/verify', { body: details, auth: false });
}

export async function resetPassword(resetToken: string, password: string, confirmPassword: string): Promise<{ ok: boolean; error?: string }> {
  const result = await apiCall('/api/auth/password/reset', { body: { resetToken, password, confirmPassword }, auth: false });
  // The backend signs out every session on a password change — drop ours too.
  if (result.ok) clearToken();
  return result;
}

// Confirms the payment with Paystack on the server and, for a plan, activates the
// Verified tick on the account.
export async function verifyPaystackPayment(reference: string, plan?: 'monthly' | 'yearly') {
  return apiCall('/api/paystack/verify', { body: { reference, plan } });
}

export interface WalletTransaction {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  /** 'USD' for the $5 listing credits; older credits are 'NGN'. */
  currency?: 'USD' | 'NGN';
  reason: string;
  postTitle?: string;
  createdAt: number;
}

export async function getWallet(): Promise<{ ok: boolean; usdBalance?: number; balance?: number; transactions?: WalletTransaction[]; error?: string }> {
  return apiCall('/api/wallet', { method: 'GET' });
}

export async function requestWithdrawal(): Promise<{ ok: boolean; paused?: boolean; error?: string }> {
  return apiCall('/api/wallet/withdraw', { body: {} });
}

// ============================= MARKETPLACE =============================

export type Result<T> = { ok: boolean; error?: string } & Partial<T>;

// Server listing → the shape the UI components use.
interface ServerListing extends Omit<ListingPost, 'createdAt'> {
  createdAt: number;
}

// People without a profile photo get an initials avatar.
export function withAvatar<T extends PosterProfile>(p: T): T {
  return p.avatar ? p : { ...p, avatar: initialsAvatar(p.name || '?') };
}

export function toListingPost(l: ServerListing): ListingPost {
  return { ...l, poster: withAvatar(l.poster), createdAt: timeAgo(l.createdAt), createdAtMs: l.createdAt };
}

export function toNotification(n: { id: string; createdAt: number } & Omit<AppNotification, 'timestamp'>): AppNotification {
  return { ...n, timestamp: timeAgo(n.createdAt), createdAtMs: n.createdAt };
}

export function timeAgo(ms?: number): string {
  if (!ms) return '';
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 45) return 'Just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ms).toLocaleDateString();
}

export async function fetchListings(): Promise<Result<{ listings: ListingPost[] }>> {
  const r = await apiCall('/api/listings', { method: 'GET' });
  return r.ok ? { ok: true, listings: (r.listings as ServerListing[]).map(toListingPost) } : r;
}

export async function fetchListing(id: string): Promise<Result<{ listing: ListingPost }>> {
  const r = await apiCall(`/api/listings/${encodeURIComponent(id)}`, { method: 'GET' });
  return r.ok ? { ok: true, listing: toListingPost(r.listing) } : r;
}

export interface NewListingInput {
  title: string;
  category: string;
  categoryLabel?: string;
  type: ListingPost['type'];
  price: string;
  pricePeriod?: string;
  location: string;
  neighborhood?: string;
  images: string[];
  description?: string;
  features?: string[];
  availability?: ListingPost['availability'];
  priceAmount?: number;
  priceCurrency?: string;
  affiliateCommission?: string;
  affiliateCommissionAmount?: number;
  affiliateCommissionCurrency?: 'NGN' | 'USD';
}

export async function createListing(input: NewListingInput): Promise<Result<{ listing: ListingPost }>> {
  const r = await apiCall('/api/listings', { body: input });
  return r.ok ? { ok: true, listing: toListingPost(r.listing) } : r;
}

// Saves changes to one of your own listings (same fields as when posting it).
export async function updateListing(id: string, input: NewListingInput): Promise<Result<{ listing: ListingPost }>> {
  const r = await apiCall(`/api/listings/${encodeURIComponent(id)}`, { method: 'PATCH', body: input });
  return r.ok ? { ok: true, listing: toListingPost(r.listing) } : r;
}

export const deleteListing = (id: string) => apiCall(`/api/listings/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const toggleLike = (id: string): Promise<Result<{ liked: boolean; likesCount: number }>> =>
  apiCall(`/api/listings/${encodeURIComponent(id)}/like`, { body: {} });
export const toggleBookmark = (id: string): Promise<Result<{ saved: boolean }>> =>
  apiCall(`/api/listings/${encodeURIComponent(id)}/bookmark`, { body: {} });
export const recordShare = (id: string, method: string) =>
  apiCall(`/api/listings/${encodeURIComponent(id)}/share`, { body: { method } });
export const recordContact = (uid: string, listingId?: string) =>
  apiCall(`/api/users/${encodeURIComponent(uid)}/contact`, { body: { listingId } });

export interface BookingInput {
  name: string;
  phone: string;
  email: string;
  date: string;
  timeSlot: string;
  bookingType: string;
  notes: string;
  referralCode?: string;
  referrerUid?: string;
}

export const bookListing = (id: string, booking: BookingInput): Promise<Result<{ reference: string }>> =>
  apiCall(`/api/listings/${encodeURIComponent(id)}/book`, { body: booking });

// ---------- profiles & reviews ----------

export async function fetchProfile(uid: string): Promise<Result<{ profile: PosterProfile }>> {
  const r = await apiCall(`/api/users/${encodeURIComponent(uid)}`, { method: 'GET' });
  if (!r.ok) return r;
  const reviews: UserReview[] = (r.profile.reviews || []).map((rv: UserReview & { createdAt?: number }) => ({
    ...rv,
    date: timeAgo(rv.createdAt),
  }));
  return { ok: true, profile: withAvatar({ ...r.profile, reviews }) };
}

export type ProfileUpdate = Partial<Pick<PosterProfile, 'name' | 'headline' | 'location' | 'businessName' | 'avatar' | 'coverImage' | 'socials'>>;

const withProfileAvatar = async (p: Promise<Result<{ profile: PosterProfile }>>) => {
  const r = await p;
  return r.ok && r.profile ? { ...r, profile: withAvatar(r.profile) } : r;
};
export const updateMyProfile = (updates: ProfileUpdate): Promise<Result<{ profile: PosterProfile }>> =>
  withProfileAvatar(apiCall('/api/me/profile', { method: 'PATCH', body: updates }));
export const cancelVerification = (): Promise<Result<{ profile: PosterProfile }>> =>
  withProfileAvatar(apiCall('/api/me/verification/cancel', { body: {} }));
export const postReview = (uid: string, rating: number, comment: string): Promise<Result<{ profile: PosterProfile }>> =>
  withProfileAvatar(apiCall(`/api/users/${encodeURIComponent(uid)}/reviews`, { body: { rating, comment } }));
export const deleteReview = (uid: string, reviewId: string) =>
  apiCall(`/api/users/${encodeURIComponent(uid)}/reviews/${encodeURIComponent(reviewId)}`, { method: 'DELETE' });

// ---------- notifications ----------

export async function fetchNotifications(): Promise<Result<{ notifications: AppNotification[] }>> {
  const r = await apiCall('/api/notifications', { method: 'GET' });
  return r.ok ? { ok: true, notifications: r.notifications.map(toNotification) } : r;
}
export const markNotificationRead = (id: string) => apiCall('/api/notifications/read', { body: { id } });
export const markAllNotificationsRead = () => apiCall('/api/notifications/read', { body: { all: true } });
export const clearNotifications = () => apiCall('/api/notifications', { method: 'DELETE' });

// ---------- photos ----------

const MAX_UPLOAD_BYTES = 850 * 1024;

// Shrinks a photo in the browser (max 1600px, JPEG) so it uploads quickly and fits the
// backend's 900 KB limit.
async function compressImage(file: File | Blob): Promise<string> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('That file is not a photo we can read.'));
      el.src = bitmapUrl;
    });
    let maxSide = 1600;
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const g = canvas.getContext('2d');
      if (!g) throw new Error('Your browser could not process this photo.');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', attempt < 3 ? 0.82 : 0.7);
      if (dataUrl.length * 0.75 <= MAX_UPLOAD_BYTES) return dataUrl;
      maxSide = Math.round(maxSide * 0.75);
    }
    throw new Error('That photo is too large. Please choose a smaller one.');
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] || 'image/jpeg';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

// Uploads a photo (a File, or a data: URL from a file picker) and returns its URL.
export async function uploadImage(source: File | string): Promise<Result<{ url: string }>> {
  try {
    const blob = typeof source === 'string' ? dataUrlToBlob(source) : source;
    const dataUrl = await compressImage(blob);
    return apiCall('/api/images', { body: { dataUrl } }, 120000);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not upload that photo.' };
  }
}

// ---------- live updates ----------

export interface LiveHandlers {
  onReady?: () => void;
  onListing?: (listing: ListingPost) => void;
  onListingDeleted?: (id: string) => void;
  onListingStats?: (stats: { id: string; likesCount?: number; sharesCount?: number }) => void;
  onProfile?: (profile: PosterProfile) => void;
  onNotification?: (notification: AppNotification) => void;
}

// Opens the server's live stream. Signed-in visitors first get a short-lived, stream-only
// token (their login token never goes in a URL). Reconnects automatically; `onReady` fires
// on every (re)connect so callers can re-sync anything missed while offline. If the stream
// token expires, a fresh one is fetched. Returns a closer.
export function subscribeLive(handlers: LiveHandlers): () => void {
  if (!BACKEND_URL || typeof EventSource === 'undefined') return () => {};
  let source: EventSource | null = null;
  let closed = false;
  let connecting = false;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let retryDelay = 2000;

  // iOS Safari drops the connection when the tab goes to the background or the phone locks,
  // and a stream that failed hard (CLOSED) never retries by itself. Reconnect in those cases.
  const scheduleRetry = () => {
    if (closed || retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      connect();
    }, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 60000);
  };
  const revive = () => {
    if (closed || document.visibilityState === 'hidden') return;
    if (!source || source.readyState === EventSource.CLOSED) {
      clearTimeout(retryTimer);
      retryTimer = undefined;
      retryDelay = 2000;
      connect();
    }
  };
  const onPageShow = (e: PageTransitionEvent) => {
    // Back/forward cache restore: the old connection is dead even if it still says OPEN.
    if (e.persisted) {
      source?.close();
      source = null;
    }
    revive();
  };
  document.addEventListener('visibilitychange', revive);
  window.addEventListener('pageshow', onPageShow);
  window.addEventListener('online', revive);

  const connect = async () => {
    if (connecting || closed) return;
    connecting = true;
    source?.close();
    source = null;
    try {
      await open();
    } finally {
      connecting = false;
    }
  };

  const open = async () => {
    let streamToken = '';
    if (getToken()) {
      const r = await apiCall('/api/stream-token', { body: {} }, 15000);
      if (r.ok && typeof r.token === 'string') streamToken = r.token;
    }
    if (closed) return;
    const url = `${BACKEND_URL}/api/stream${streamToken ? `?token=${encodeURIComponent(streamToken)}` : ''}`;
    const es = new EventSource(url);
    source = es;
    const on = <T,>(event: string, fn?: (data: T) => void) =>
      fn &&
      es.addEventListener(event, (e) => {
        try {
          fn(JSON.parse((e as MessageEvent).data));
        } catch {
          // ignore malformed events
        }
      });
    es.addEventListener('error', () => {
      if (es.readyState === EventSource.CLOSED && source === es) scheduleRetry();
    });
    es.addEventListener('ready', (e) => {
      retryDelay = 2000;
      try {
        const { signedIn } = JSON.parse((e as MessageEvent).data);
        // Stream token expired while we're still signed in: reconnect with a fresh one.
        if (!signedIn && streamToken && getToken()) {
          es.close();
          if (!closed) setTimeout(connect, 1000);
          return;
        }
      } catch {
        // ignore
      }
      handlers.onReady?.();
    });
    on<ServerListing>('listing', handlers.onListing && ((l) => handlers.onListing!(toListingPost(l))));
    on<{ id: string }>('listing-deleted', handlers.onListingDeleted && ((d) => handlers.onListingDeleted!(d.id)));
    on('listing-stats', handlers.onListingStats);
    on<PosterProfile>('profile', handlers.onProfile && ((p) => handlers.onProfile!(withAvatar(p))));
    on<{ id: string; createdAt: number } & Omit<AppNotification, 'timestamp'>>(
      'notification',
      handlers.onNotification && ((n) => handlers.onNotification!(toNotification(n)))
    );
    // Owner changed the site settings (maintenance, announcement) from /admin.
    es.addEventListener('site-settings', (e) => {
      try {
        window.dispatchEvent(new CustomEvent('agentshq-site-settings', { detail: JSON.parse((e as MessageEvent).data) }));
      } catch {
        // ignore malformed events
      }
    });
    // Escrow order updates (payment confirmed, shipped, released…) — open order views listen.
    es.addEventListener('escrow-order', (e) => {
      try {
        window.dispatchEvent(new CustomEvent('agentshq-escrow-order', { detail: JSON.parse((e as MessageEvent).data) }));
      } catch {
        // ignore malformed events
      }
    });
  };

  connect();
  return () => {
    closed = true;
    clearTimeout(retryTimer);
    document.removeEventListener('visibilitychange', revive);
    window.removeEventListener('pageshow', onPageShow);
    window.removeEventListener('online', revive);
    source?.close();
  };
}

// ---------- paid features ----------

export const BOOST_PRICE_NAIRA = 1500;
export const BOOST_DAYS = 14;

// Featured Boost: after a successful Paystack charge, the server confirms the payment and
// features the listing for 14 days (or extends an active boost).
export async function boostListing(id: string, reference: string): Promise<Result<{ listing: ListingPost }>> {
  const r = await apiCall(`/api/listings/${encodeURIComponent(id)}/boost`, { body: { reference } });
  return r.ok ? { ok: true, listing: toListingPost(r.listing) } : r;
}

// True while a listing's Featured Boost is running (ends on time even offline).
export const isFeaturedNow = (l: Pick<ListingPost, 'isFeatured' | 'featuredUntil'>) =>
  Boolean(l.isFeatured && (!l.featuredUntil || l.featuredUntil > Date.now()));

// Feed order: Featured first, then Verified accounts (priority ranking), then newest.
export function rankListings(list: ListingPost[]): ListingPost[] {
  const score = (l: ListingPost) =>
    (isFeaturedNow(l) ? 2 : 0) + (l.poster.verified ? 1 : 0);
  return [...list].sort((a, b) => score(b) - score(a) || (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

// Priority support for Verified accounts: WhatsApp when VITE_SUPPORT_WHATSAPP is set,
// otherwise a flagged email to the support inbox.
export const SUPPORT_EMAIL = 'agenthq.support@gmail.com';
const SUPPORT_WHATSAPP = (import.meta.env.VITE_SUPPORT_WHATSAPP || '').replace(/[^0-9]/g, '');

export function prioritySupportLink(user: { name: string; email?: string }): string {
  const intro = `Hi AgentsHQ, I'm ${user.name}${user.email ? ` (${user.email})` : ''}, a Verified account holder. I need help with: `;
  return SUPPORT_WHATSAPP
    ? `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`[PRIORITY – VERIFIED] ${intro}`)}`
    : `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[PRIORITY – VERIFIED] Support request')}&body=${encodeURIComponent(intro)}`;
}
