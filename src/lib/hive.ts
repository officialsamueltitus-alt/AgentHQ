// Hive payments, payouts and registry, site side. Buyers pay HBD or HIVE into the AgentsHQ
// escrow account (with Hive Keychain or HiveSigner); sellers and referrers are paid to their
// Hive accounts when an admin releases the sale. Nothing here ever asks for a Hive private key.

import { apiCall, Result } from './api';

export type HiveAsset = 'HBD' | 'HIVE';

export interface EscrowQuote {
  available: boolean;
  reason?: string;
  usd?: number;
  tokens?: Partial<Record<string, { amount: string; rate?: number; hiveUsd?: number }>>;
  seller?: { name: string; ownershipVerified: boolean; wallet: string };
  escrow?: boolean;
}

// A listing's record on the Hive registry (custom_json from the AgentsHQ registry account).
export interface ChainRecord {
  chain?: 'hive';
  registryAccount?: string | null;
  registered: boolean;
  status: string | null;
  hash: string;
  recordedHash: string | null;
  matchesRecord: boolean | null;
  signature: string | null;
  explorer: string | null;
  registeredAt: number | null;
  onChain: { found: boolean | null; memoMatches?: boolean; signedByRegistry?: boolean; blockTime?: number | null } | null;
  salesCount: number;
  sales: { status: string; token: string; amount: string; paidAt: number; anchors: { type: string; explorer: string }[] }[];
}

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

export const isMobileDevice = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
