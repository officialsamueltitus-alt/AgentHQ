// Solana Pay + on-chain registry, site side. Payments go from the buyer's wallet straight to
// the seller's wallet; the AgentsHQ server fixes the amount and confirms the payment on-chain.
// Nothing here ever asks for a seed phrase or private key.

import { apiCall, Result } from './api';

export type SolToken = 'USDC' | 'SOL';
export type SolOrderStatus = 'pending' | 'confirming' | 'paid' | 'shipped' | 'delivered' | 'expired' | 'cancelled';

export interface SolOrderEvent {
  type: 'created' | 'paid' | 'shipped' | 'delivered' | 'cancelled';
  at: number;
  note?: string;
  signature?: string;
  explorer?: string | null;
  anchor?: string;
  anchorExplorer?: string | null;
}

// Orders from both chains share this shape (Hive orders set chain: 'hive' and a memo).
export interface SolOrder {
  id: string;
  chain?: 'solana' | 'hive';
  memo?: string;
  role: 'buyer' | 'seller';
  listingId: string;
  listingTitle: string;
  listingImage: string;
  buyerName: string;
  sellerName: string;
  token: string;
  amount: string;
  usd: number;
  priceLabel: string;
  recipient: string;
  status: SolOrderStatus;
  cluster: string;
  createdAt: number;
  quoteExpiresAt: number;
  paidAt: number | null;
  signature: string | null;
  explorer: string | null;
  payUrl: string | null;
  events: SolOrderEvent[];
}

export interface SolPayout {
  address: string;
  ownershipVerified: boolean;
  updatedAt: number | null;
  explorer: string;
}

export interface SolQuote {
  available: boolean;
  reason?: string;
  usd?: number;
  tokens?: Partial<Record<string, { amount: string; solUsd?: number; hiveUsd?: number }>>;
  seller?: { name: string; ownershipVerified: boolean; wallet: string };
  cluster?: string;
}

export interface ChainRecord {
  chain?: 'hive';
  cluster?: string;
  registryAddress?: string | null;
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

const id = (v: string) => encodeURIComponent(v);

export const getMySolana = (): Promise<Result<{ payout: SolPayout | null; pending: { address: string } | null; cluster: string }>> =>
  apiCall('/api/me/solana', { method: 'GET' });
export const startPayoutChange = (address: string): Promise<Result<{ pending: { address: string } }>> =>
  apiCall('/api/me/solana/payout', { body: { address } });
export const confirmPayoutChange = (code: string): Promise<Result<{ payout: SolPayout }>> =>
  apiCall('/api/me/solana/payout/confirm', { body: { code } });
export const removePayout = (): Promise<Result<{ payout: null }>> => apiCall('/api/me/solana/payout', { method: 'DELETE' });
export const getOwnershipChallenge = (): Promise<Result<{ message: string; address: string }>> =>
  apiCall('/api/me/solana/payout/challenge', { body: {} });
export const submitOwnershipSignature = (signature: string): Promise<Result<{ payout: SolPayout }>> =>
  apiCall('/api/me/solana/payout/verify-ownership', { body: { signature } });

export const getSolQuote = (listingId: string): Promise<Result<SolQuote>> => apiCall(`/api/solana/quote/${id(listingId)}`, { method: 'GET' });
export const createSolOrder = (listingId: string, token: string): Promise<Result<{ order: SolOrder; qr: string }>> =>
  apiCall('/api/solana/orders', { body: { listingId, token } });
export const getSolOrder = (orderId: string): Promise<Result<{ order: SolOrder; qr: string | null }>> =>
  apiCall(`/api/solana/orders/${id(orderId)}`, { method: 'GET' });
export const checkSolOrder = (orderId: string): Promise<Result<{ order: SolOrder }>> =>
  apiCall(`/api/solana/orders/${id(orderId)}/check`, { body: {} });
export const cancelSolOrder = (orderId: string): Promise<Result<{ order: SolOrder }>> =>
  apiCall(`/api/solana/orders/${id(orderId)}/cancel`, { body: {} });
export const markSolOrderShipped = (orderId: string, note: string): Promise<Result<{ order: SolOrder }>> =>
  apiCall(`/api/solana/orders/${id(orderId)}/ship`, { body: { note } });
export const confirmSolOrderReceived = (orderId: string): Promise<Result<{ order: SolOrder }>> =>
  apiCall(`/api/solana/orders/${id(orderId)}/received`, { body: {} });
export const listSolOrders = (): Promise<Result<{ orders: SolOrder[] }>> => apiCall('/api/solana/orders', { method: 'GET' });
export const getChainRecord = (listingId: string, deep = false): Promise<Result<ChainRecord>> =>
  apiCall(`/api/chain/listings/${id(listingId)}${deep ? '?deep=1' : ''}`, { method: 'GET', auth: false });

// ---------- address helpers ----------

// Quick client-side shape check (the server does the full check, including on-chain).
export const looksLikeSolanaAddress = (v: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v.trim());
export const shortAddress = (a: string) => (a && a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a);

// Live subscription to order updates pushed over the live stream.
export function onSolOrderUpdate(fn: (order: SolOrder) => void): () => void {
  const handler = (e: Event) => fn((e as CustomEvent<SolOrder>).detail);
  window.addEventListener('agentshq-sol-order', handler);
  return () => window.removeEventListener('agentshq-sol-order', handler);
}

// ---------- browser wallets (Phantom, Solflare, Backpack) ----------

interface InjectedProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  isBackpack?: boolean;
  publicKey?: { toString(): string } | null;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey?: { toString(): string } } | void>;
  disconnect?: () => Promise<void>;
  signMessage?: (message: Uint8Array, display?: string) => Promise<{ signature: Uint8Array } | Uint8Array>;
}

export interface DetectedWallet {
  name: 'Phantom' | 'Solflare' | 'Backpack' | 'Solana wallet';
  provider: InjectedProvider;
}

export function detectWallets(): DetectedWallet[] {
  const w = window as unknown as {
    phantom?: { solana?: InjectedProvider };
    solflare?: InjectedProvider;
    backpack?: InjectedProvider;
    solana?: InjectedProvider;
  };
  const found: DetectedWallet[] = [];
  if (w.phantom?.solana?.isPhantom) found.push({ name: 'Phantom', provider: w.phantom.solana });
  if (w.solflare?.isSolflare) found.push({ name: 'Solflare', provider: w.solflare });
  if (w.backpack?.isBackpack) found.push({ name: 'Backpack', provider: w.backpack });
  if (!found.length && w.solana) found.push({ name: 'Solana wallet', provider: w.solana });
  return found;
}

export async function connectWallet(wallet: DetectedWallet): Promise<string> {
  const res = await wallet.provider.connect();
  const key = (res && 'publicKey' in res && res.publicKey) || wallet.provider.publicKey;
  if (!key) throw new Error('The wallet did not share an address.');
  return key.toString();
}

const b58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function toBase58(bytes: Uint8Array): string {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let out = '';
  while (n > 0n) {
    out = b58[Number(n % 58n)] + out;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    out = '1' + out;
  }
  return out;
}

// Asks the wallet to sign a plain-text message (free, no transaction). Returns base58.
export async function signWithWallet(wallet: DetectedWallet, message: string): Promise<string> {
  if (!wallet.provider.signMessage) throw new Error(`${wallet.name} can't sign messages here. Try another wallet.`);
  const res = await wallet.provider.signMessage(new TextEncoder().encode(message), 'utf8');
  const sig = res instanceof Uint8Array ? res : res.signature;
  return toBase58(sig);
}

// Is this a phone/tablet? (Solana Pay links open wallet apps directly there.)
export const isMobileDevice = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
