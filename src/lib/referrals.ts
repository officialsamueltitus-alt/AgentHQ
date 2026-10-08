// Referral links: ?post=<listing>&ref=<code>&refUserId=<uid>. The link the buyer opened last
// for a listing is remembered (on this device, and on the server once they're signed in), so
// when they pay, the commission the seller set goes to exactly the person who referred them.

import { apiCall, Result, getToken } from './api';

const KEY = 'agentshq_referrals_v1';
const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_RE = /^[A-Z0-9]{4,12}$/;
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

export interface StoredReferral {
  code: string;
  userId?: string;
  at: number;
}

function readAll(): Record<string, StoredReferral> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (!raw || typeof raw !== 'object') return {};
    const now = Date.now();
    const out: Record<string, StoredReferral> = {};
    for (const [listingId, r] of Object.entries(raw as Record<string, StoredReferral>)) {
      if (r && typeof r.code === 'string' && CODE_RE.test(r.code) && now - Number(r.at) < TTL_MS) out[listingId] = r;
    }
    return out;
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, StoredReferral>) {
  try {
    // Keep the 50 most recent.
    const entries = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, 50);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // storage blocked (private mode): the server-side record still works once signed in
  }
}

export function getStoredReferral(listingId: string): StoredReferral | null {
  return readAll()[listingId] || null;
}

/** Records the referral link the visitor arrived with. The last link opened wins. */
export function rememberReferral(listingId: string, code: string, userId?: string | null): StoredReferral | null {
  const c = String(code || '').trim().toUpperCase();
  if (!ID_RE.test(listingId) || !CODE_RE.test(c)) return null;
  const r: StoredReferral = { code: c, userId: userId && ID_RE.test(userId) ? userId : undefined, at: Date.now() };
  const all = readAll();
  all[listingId] = r;
  writeAll(all);
  return r;
}

/** Tells the server which referrer's link this signed-in buyer opened (no-op when signed out). */
export async function trackReferral(listingId: string): Promise<void> {
  const r = getStoredReferral(listingId);
  if (!r || !getToken()) return;
  await apiCall('/api/referrals/track', { body: { listingId, ref: r.code, refUid: r.userId } }).catch(() => undefined);
}

/** Sends every remembered referral to the server (after signing in). */
export async function syncReferrals(): Promise<void> {
  if (!getToken()) return;
  for (const listingId of Object.keys(readAll())) await trackReferral(listingId);
}

/** The referrer's real name, from their account (never from the link). */
export const lookupReferrer = (code: string, userId?: string): Promise<Result<{ referrer: { name: string; code: string } | null }>> =>
  apiCall(`/api/referrals/lookup?ref=${encodeURIComponent(code)}${userId ? `&refUid=${encodeURIComponent(userId)}` : ''}`, { method: 'GET', auth: false });

export interface Commission {
  id: string;
  chain: 'solana' | 'hive';
  listingId: string;
  listingTitle: string;
  listingImage: string;
  commissionLabel: string;
  amount: string;
  token: string;
  status: 'pending' | 'paid' | 'no_wallet' | 'forfeited' | 'too_small' | 'refunded';
  note: string | null;
  txId: string | null;
  explorer: string | null;
  createdAt: number;
  paidAt: number | null;
}

export const myCommissions = (): Promise<Result<{ commissions: Commission[] }>> => apiCall('/api/referrals/mine', { method: 'GET' });
