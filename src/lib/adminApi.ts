// Owner admin panel (/admin) API. The admin session lives in sessionStorage (cleared when the
// tab closes) and is separate from any user login.
import { BACKEND_URL, setApiTokenOverride } from './api';

const KEY = 'agentshq_admin_session';

export const getAdminToken = (): string | null => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};
export const setAdminToken = (t: string | null) => {
  try {
    if (t) sessionStorage.setItem(KEY, t);
    else sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  setApiTokenOverride(t);
};

type R<T = Record<string, unknown>> = Promise<{ ok: boolean; status: number; error?: string } & Partial<T>>;

async function call<T>(path: string, method = 'GET', body?: unknown): R<T> {
  type Out = Awaited<R<T>>;
  if (!BACKEND_URL) return { ok: false, status: 0, error: 'Backend is not configured (VITE_BACKEND_URL).' } as Out;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const t = getAdminToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    return { ...data, ok: res.ok && data.ok !== false, status: res.status } as Out;
  } catch {
    return { ok: false, status: 0, error: 'Could not reach the server. Check your connection.' } as Out;
  }
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  businessName: string;
  authProvider: string;
  emailVerified: boolean;
  verifiedTick: boolean;
  verificationExpiresAt: number | null;
  createdAt: number | null;
  listingsCount: number;
  rating: number;
  reviewCount: number;
  avatar: string;
  hivePayout: string | null;
  bankPayout?: string | null;
  moderation: {
    status: 'active' | 'banned' | 'suspended' | 'frozen' | 'blocked';
    banned: { at: number; reason: string } | null;
    suspendedUntil: number | null;
    suspendReason: string;
    frozen: { at: number; reason: string } | null;
    blocked: { at: number; reason: string } | null;
  };
  history: { action: string; reason?: string; days?: number; at: number }[];
}

export interface AdminListing {
  id: string;
  title: string;
  price: string;
  category: string;
  location: string;
  image: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail: string;
  hidden: boolean;
  hiddenReason: string;
  visible: boolean;
  featured: boolean;
  createdAt: number;
  likes: number;
}

export interface SiteSettings {
  maintenance: boolean;
  maintenanceMessage: string;
  announcement: string;
  announcementTone: 'info' | 'success' | 'warning';
  signupsOpen: boolean;
  postingOpen: boolean;
  cryptoPayments: boolean;
  ngnPayments?: boolean;
  banners?: { title: string; text: string; tone: 'hive' | 'emerald' | 'ink' | 'amber' | 'sky' }[];
}

export const adminStatus = () => call<{ firstRun: boolean; recoveryEmail: string | null }>('/api/admin/panel/status');
export const adminLogin = (password: string) => call<{ token: string; mustChange: boolean }>('/api/admin/login', 'POST', { password });
export const adminChangePassword = (current: string, next: string) => call<{ token: string }>('/api/admin/password', 'POST', { current, next });
export const adminForgot = () => call<{ sentTo: string }>('/api/admin/password/forgot', 'POST', {});
export const adminReset = (code: string, next: string) => call<{ token: string }>('/api/admin/password/reset', 'POST', { code, next });
export const adminMe = () => call<{ recoveryEmail: string | null; passwordChangedAt: number | null; sessionHours: number }>('/api/admin/me');
export const adminStats = () =>
  call<{
    users: Record<string, number>;
    listings: Record<string, number>;
    escrow: { byStatus: Record<string, number>; heldUsd: number; releasedUsd: number; disputes: number };
  }>('/api/admin/stats');
export const adminUsers = (q: string, status: string, type: string) =>
  call<{ users: AdminUser[]; total: number }>(`/api/admin/users?q=${encodeURIComponent(q)}&status=${status}&type=${type}`);
export const adminUserDetail = (uid: string) =>
  call<{ user: AdminUser; listings: { id: string; title: string; price: string; hidden: boolean; visible: boolean; createdAt: number }[]; orders: { id: string; role: string; title: string; amount: string; status: string; at: number }[] }>(
    `/api/admin/users/${encodeURIComponent(uid)}`
  );
export const adminModerate = (uid: string, action: string, reason: string, days?: number) => call<{ user: AdminUser }>(`/api/admin/users/${encodeURIComponent(uid)}/moderate`, 'POST', { action, reason, days });
export const adminSetVerified = (uid: string, on: boolean, days?: number) => call<{ user: AdminUser }>(`/api/admin/users/${encodeURIComponent(uid)}/verified`, 'POST', { on, days });
export const adminDeleteUser = (uid: string, reason: string, confirm: string) => call(`/api/admin/users/${encodeURIComponent(uid)}/delete`, 'POST', { reason, confirm });
export const adminListings = (q: string, status: string) => call<{ listings: AdminListing[]; total: number }>(`/api/admin/listings?q=${encodeURIComponent(q)}&status=${status}`);
export const adminModerateListing = (id: string, action: string, reason = '', days?: number) => call(`/api/admin/listings/${encodeURIComponent(id)}/moderate`, 'POST', { action, reason, days });
export const adminGetSettings = () => call<{ settings: SiteSettings }>('/api/admin/settings');
export const adminSaveSettings = (s: Partial<SiteSettings>) => call<{ settings: SiteSettings }>('/api/admin/settings', 'PUT', s);
// Broadcasts: to all users, or to specific users by email or account ID; in-app + email.
export interface BroadcastRecipient {
  id: string;
  name: string;
  email: string | null;
  status: 'active' | 'restricted';
  emailOptOut: boolean;
}
export interface BroadcastItem {
  id: string;
  title: string;
  message: string;
  audience: 'all' | 'selected';
  email: boolean;
  total: number;
  inApp: number;
  emailed: number;
  emailSkipped: number;
  emailFailed: number;
  notFound: string[];
  status: 'sending' | 'done';
  createdAt: number;
  finishedAt: number | null;
}
export const adminResolveRecipients = (audience: 'all' | 'selected', recipients: string) =>
  call<{ count: number; recipients?: BroadcastRecipient[]; notFound?: string[] }>('/api/admin/broadcast/resolve', 'POST', { audience, recipients });
export const adminBroadcast = (b: { audience: 'all' | 'selected'; recipients?: string; title: string; message: string; email: boolean }) =>
  call<{ id: string; total: number; notFound: string[] }>('/api/admin/broadcast', 'POST', b);
export const adminBroadcasts = () => call<{ broadcasts: BroadcastItem[] }>('/api/admin/broadcasts');
export const adminAudit = () => call<{ entries: { id: string; source: string; action: string; at: number; [k: string]: unknown }[] }>('/api/admin/audit');

export const adminSystemHealth = () =>
  call<{ ready: boolean; config: Record<string, boolean>; missing: string[]; siteUrl: string | null; email: { provider: string; smtp: string } }>('/api/admin/system/health');

// $1-per-sale platform fee: where it's sent (a Hive account) and totals so far.
export interface PlatformFee {
  feeUsd: number;
  account: string | null;
  explorer: string | null;
  setAt: number | null;
  setBy: string | null;
  sales: number;
  collected: Record<string, string>;
  keptInEscrow: Record<string, string>;
}
export const adminGetPlatformFee = () => call<PlatformFee>('/api/admin/platform-fee');
export const adminPlatformFeeCode = (account: string) => call<{ sentTo: string }>('/api/admin/platform-fee/code', 'POST', { account });
export const adminSetPlatformFee = (account: string, code: string) => call<{ account: string | null }>('/api/admin/platform-fee', 'PUT', { account, code });
