// Hive payments + registry, site side. Buyers transfer HBD or HIVE straight to the seller's
// Hive account (with Hive Keychain or HiveSigner); the server confirms it on-chain once the
// block is irreversible. Nothing here ever asks for a Hive private key.

import { apiCall, Result } from './api';
import { SolOrder, SolQuote, ChainRecord } from './solana';

export type HiveAsset = 'HBD' | 'HIVE';

export interface HivePayout {
  account: string;
  ownershipVerified: boolean;
  updatedAt: number | null;
  explorer: string;
}

const id = (v: string) => encodeURIComponent(v);

export const getMyHive = (): Promise<Result<{ payout: HivePayout | null; pending: { account: string } | null }>> => apiCall('/api/me/hive', { method: 'GET' });
export const startHivePayout = (account: string): Promise<Result<{ pending: { account: string } }>> => apiCall('/api/me/hive/payout', { body: { account } });
export const confirmHivePayout = (code: string): Promise<Result<{ payout: HivePayout }>> => apiCall('/api/me/hive/payout/confirm', { body: { code } });
export const removeHivePayout = (): Promise<Result<{ payout: null }>> => apiCall('/api/me/hive/payout', { method: 'DELETE' });
export const getHiveChallenge = (): Promise<Result<{ message: string; account: string }>> => apiCall('/api/me/hive/payout/challenge', { body: {} });
export const submitHiveSignature = (signature: string): Promise<Result<{ payout: HivePayout }>> =>
  apiCall('/api/me/hive/payout/verify-ownership', { body: { signature } });

export const getHiveQuote = (listingId: string): Promise<Result<SolQuote>> => apiCall(`/api/hive/quote/${id(listingId)}`, { method: 'GET' });
export const createHiveOrder = (listingId: string, token: string): Promise<Result<{ order: SolOrder; qr: string }>> => apiCall('/api/hive/orders', { body: { listingId, token } });
export const getHiveOrder = (orderId: string): Promise<Result<{ order: SolOrder; qr: string | null }>> => apiCall(`/api/hive/orders/${id(orderId)}`, { method: 'GET' });
export const checkHiveOrder = (orderId: string): Promise<Result<{ order: SolOrder }>> => apiCall(`/api/hive/orders/${id(orderId)}/check`, { body: {} });
export const cancelHiveOrder = (orderId: string): Promise<Result<{ order: SolOrder }>> => apiCall(`/api/hive/orders/${id(orderId)}/cancel`, { body: {} });
export const markHiveOrderShipped = (orderId: string, note: string): Promise<Result<{ order: SolOrder }>> => apiCall(`/api/hive/orders/${id(orderId)}/ship`, { body: { note } });
export const confirmHiveOrderReceived = (orderId: string): Promise<Result<{ order: SolOrder }>> => apiCall(`/api/hive/orders/${id(orderId)}/received`, { body: {} });
export const listHiveOrders = (): Promise<Result<{ orders: SolOrder[] }>> => apiCall('/api/hive/orders', { method: 'GET' });
export const getHiveChainRecord = (listingId: string, deep = false): Promise<Result<ChainRecord>> =>
  apiCall(`/api/chain/hive/listings/${id(listingId)}${deep ? '?deep=1' : ''}`, { method: 'GET', auth: false });

// Hive usernames: 3–16 chars, lowercase letters, digits, dots and hyphens.
export const normaliseHiveName = (v: string) => v.trim().replace(/^@/, '').toLowerCase();
export const looksLikeHiveName = (v: string) =>
  /^[a-z][a-z0-9.-]{1,14}[a-z0-9]$/.test(normaliseHiveName(v)) && normaliseHiveName(v).split('.').every((p) => p.length >= 3);

// ---------- Hive Keychain (browser extension / Keychain mobile app browser) ----------

interface KeychainResponse {
  success: boolean;
  error?: string;
  message?: string;
  result?: string | { id?: string };
  data?: { username?: string };
  publicKey?: string;
}
interface Keychain {
  requestTransfer: (username: string | null, to: string, amount: string, memo: string, currency: string, cb: (r: KeychainResponse) => void, enforce?: boolean) => void;
  requestSignBuffer: (username: string | null, message: string, role: 'Posting' | 'Active' | 'Memo', cb: (r: KeychainResponse) => void) => void;
}

export const getKeychain = (): Keychain | null => (window as unknown as { hive_keychain?: Keychain }).hive_keychain || null;

// Opens Keychain's transfer prompt pre-filled with the exact amount, asset, account and memo.
export function keychainTransfer(to: string, amount: string, asset: string, memo: string): Promise<void> {
  const kc = getKeychain();
  if (!kc) return Promise.reject(new Error('Hive Keychain is not installed in this browser.'));
  return new Promise((resolve, reject) =>
    kc.requestTransfer(null, to, amount, memo, asset, (r) => (r.success ? resolve() : reject(new Error(r.message || r.error || 'The transfer was cancelled.'))), false)
  );
}

// Signs a plain message with the account's posting key (free; no transaction). Returns hex.
export function keychainSign(account: string, message: string): Promise<string> {
  const kc = getKeychain();
  if (!kc) return Promise.reject(new Error('Hive Keychain is not installed in this browser.'));
  return new Promise((resolve, reject) =>
    kc.requestSignBuffer(account, message, 'Posting', (r) =>
      r.success && typeof r.result === 'string' ? resolve(r.result) : reject(new Error(r.message || r.error || 'Signing was cancelled.'))
    )
  );
}
