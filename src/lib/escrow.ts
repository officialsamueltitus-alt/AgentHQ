// AgentsHQ escrow, site side. Every payment (Hive, or naira through Paystack) goes to AgentsHQ
// and is held until an admin releases it to the seller or refunds the buyer. Buyers never see
// where the seller is paid. Buyers and sellers can confirm delivery, open disputes and
// message, but never cancel or move funds.

import { apiCall, Result } from './api';
import { EscrowQuote } from './hive';
import { getStoredReferral } from './referrals';

export type Chain = 'hive' | 'ngn';
export const CHAIN_LABEL: Record<Chain, string> = { hive: 'Hive', ngn: 'Naira (Paystack)' };
export type EscrowStatus =
  | 'awaiting_payment'
  | 'confirming'
  | 'held'
  | 'disputed'
  | 'releasing'
  | 'released'
  | 'refunding'
  | 'refunded'
  | 'payout_failed'
  | 'expired'
  | 'cancelled';

export interface EscrowEvent {
  type: string;
  at: number;
  note?: string;
  by?: string;
  signature?: string;
  explorer?: string | null;
  anchor?: string;
  anchorExplorer?: string | null;
}

export interface DisputeMessage {
  from: 'buyer' | 'seller' | 'admin';
  name: string;
  text: string;
  at: number;
}

export interface EscrowOrder {
  id: string;
  chain: Chain;
  role: 'buyer' | 'seller' | 'admin';
  listingId: string;
  listingTitle: string;
  listingImage: string;
  buyerName: string;
  sellerName: string;
  token: string;
  amount: string;
  usd: number;
  priceLabel: string;
  escrowTo: string;
  recipient: string;
  memo?: string;
  payUrl?: string | null;
  status: EscrowStatus;
  createdAt: number;
  quoteExpiresAt: number;
  paidAt: number | null;
  signature: string | null;
  explorer: string | null;
  buyerConfirmation: { status: 'received' | 'not_received'; at: number; note?: string } | null;
  sellerConfirmation: { status: 'sent' | 'delivered'; at: number; note?: string } | null;
  dispute: { openedBy: 'buyer' | 'seller'; reason: string; at: number; messages: DisputeMessage[] } | null;
  resolution: { action: string; by: string; reason?: string; at: number } | null;
  payout: { action: 'release' | 'refund'; status: string; txId: string | null; explorer: string | null; at: number } | null;
  events: EscrowEvent[];
  /** Referral commission locked at purchase (buyers only see the referrer's name). */
  referral?: EscrowReferral | null;
  /** $1 AgentsHQ fee per sale, taken from the seller's proceeds (sellers and admins only). */
  platformFee?: { usd: number; amount: string; token: string; status: 'pending' | 'paid' | 'kept_in_escrow' | 'not_charged'; to?: string | null } | null;
  sellerReceives?: string | null;
  // admin-only
  buyerUid?: string;
  sellerUid?: string;
  sellerPayout?: { to: string; display: string; ownershipVerified: boolean; updatedAt: number; bankName?: string; bankCode?: string; accountNumber?: string; accountName?: string } | null;
  /** Naira orders: the admin pays by bank transfer, then records the reference. */
  manualRelease?: boolean;
  /** Admin: who paid, who gets paid, for what, and the split. */
  summary?: AdminPaymentSummary;
  payer?: string | null;
  paidAmount?: string | null;
  approvals?: { action: string; adminUid: string; name: string; reason?: string; at: number }[];
  needsDualApproval?: boolean;
  releaseAvailableAt?: number | null;
}

export interface AdminPaymentSummary {
  method: string;
  product: { id: string; title: string; price: string };
  paidBy: { uid: string; name: string; email?: string | null };
  payTo: { uid: string; name: string; email?: string | null; destination: string | null };
  total: string;
  usd: number;
  commission: { to: string; uid?: string; email?: string | null; label?: string; amount: string; destination: string | null; status?: string; note?: string | null } | null;
  platformFee: string | null;
  sellerReceives: string | null;
}

export type ReferralStatus = 'pending' | 'paid' | 'no_wallet' | 'forfeited' | 'too_small' | 'refunded';
export interface EscrowReferral {
  name: string;
  commissionLabel?: string;
  amount?: string;
  token?: string;
  status?: ReferralStatus;
  note?: string | null;
  txId?: string | null;
  explorer?: string | null;
  // admin-only
  uid?: string;
  code?: string;
  to?: string | null;
  display?: string | null;
}

export interface EscrowConfig {
  chains: Partial<Record<Chain, { enabled: boolean; tokens: string[]; escrow: { display: string; explorer: string | null } | null; provider?: string }>>;
  isAdmin: boolean;
  dualApprovalUsd: number;
}

const id = (v: string) => encodeURIComponent(v);
type OrderResult = Promise<Result<{ order: EscrowOrder }>>;

export const getEscrowConfig = (): Promise<Result<EscrowConfig>> => apiCall('/api/escrow/config', { method: 'GET' });
export const getEscrowQuote = (chain: Chain, listingId: string): Promise<Result<EscrowQuote & { escrow?: boolean }>> =>
  apiCall(`/api/escrow/quote/${id(listingId)}?chain=${chain}`, { method: 'GET' });
// The referral link this buyer last opened for the listing (if any) goes with the order, so
// the commission is locked to exactly that referrer.
export const createEscrowOrder = (chain: Chain, listingId: string, token: string): Promise<Result<{ order: EscrowOrder; qr: string }>> => {
  const ref = getStoredReferral(listingId);
  return apiCall('/api/escrow/orders', { body: { chain, listingId, token, ...(ref ? { ref: ref.code, refUid: ref.userId } : {}) } });
};
export const getEscrowOrder = (orderId: string): Promise<Result<{ order: EscrowOrder; qr: string | null }>> => apiCall(`/api/escrow/orders/${id(orderId)}`, { method: 'GET' });
export const checkEscrowOrder = (orderId: string): OrderResult => apiCall(`/api/escrow/orders/${id(orderId)}/check`, { body: {} });
export const listEscrowOrders = (): Promise<Result<{ orders: EscrowOrder[] }>> => apiCall('/api/escrow/orders', { method: 'GET' });
export const confirmEscrowOrder = (orderId: string, action: 'received' | 'not_received' | 'sent' | 'delivered', note = ''): OrderResult =>
  apiCall(`/api/escrow/orders/${id(orderId)}/confirm`, { body: { action, note } });
export const openEscrowDispute = (orderId: string, reason: string, message: string): OrderResult =>
  apiCall(`/api/escrow/orders/${id(orderId)}/dispute`, { body: { reason, message } });
export const sendEscrowMessage = (orderId: string, text: string): OrderResult => apiCall(`/api/escrow/orders/${id(orderId)}/messages`, { body: { text } });

// ---------- admin ----------
export const adminListEscrow = (status = 'open'): Promise<Result<{ orders: EscrowOrder[] }>> => apiCall(`/api/admin/escrow/orders?status=${id(status)}`, { method: 'GET' });
export const adminEscrowOverview = (): Promise<
  Result<{ balances: Record<string, Record<string, string> | null>; counts: Record<string, number>; dualApprovalUsd: number; admins: number }>
> => apiCall('/api/admin/escrow/overview', { method: 'GET' });
export const adminEscrowAudit = (): Promise<Result<{ entries: { id: string; at: number; action: string; adminEmail?: string; orderId?: string; detail?: string; txId?: string }[] }>> =>
  apiCall('/api/admin/escrow/audit', { method: 'GET' });
export const adminRequestCode = (orderId: string, action: 'release' | 'refund' | 'cancel'): Promise<Result<{ sentTo: string }>> =>
  apiCall(`/api/admin/escrow/orders/${id(orderId)}/code`, { body: { action } });
export const adminApprove = (
  orderId: string,
  action: 'release' | 'refund' | 'cancel',
  code: string,
  reason: string,
  transferRef = ''
): Promise<Result<{ order: EscrowOrder; pendingSecondApproval?: boolean; note?: string }>> =>
  apiCall(`/api/admin/escrow/orders/${id(orderId)}/approve`, { body: { action, code, reason, ...(transferRef ? { transferRef } : {}) } });
export const adminMessage = (orderId: string, text: string): OrderResult => apiCall(`/api/admin/escrow/orders/${id(orderId)}/messages`, { body: { text } });

export const STATUS_LABEL: Record<EscrowStatus, string> = {
  awaiting_payment: 'Awaiting payment',
  confirming: 'Confirming payment',
  held: 'Held in escrow',
  disputed: 'In dispute',
  releasing: 'Releasing to seller',
  released: 'Completed',
  refunding: 'Refunding buyer',
  refunded: 'Refunded',
  payout_failed: 'Payout needs retry',
  expired: 'Expired',
  cancelled: 'Cancelled',
};

// Live order updates pushed over the event stream (payment confirmed, shipped, released…).
export function onEscrowOrderUpdate(fn: (order: EscrowOrder) => void): () => void {
  const handler = (e: Event) => fn((e as CustomEvent<EscrowOrder>).detail);
  window.addEventListener('agentshq-escrow-order', handler);
  return () => window.removeEventListener('agentshq-escrow-order', handler);
}

// ---------- naira payouts (your own bank account: only you and AgentsHQ admins see it) ----------
export interface BankPayout {
  bankName: string;
  bankCode?: string;
  accountNumber: string;
  accountName: string;
  updatedAt?: number | null;
}
export const getNgnBanks = (): Promise<Result<{ banks: { name: string; code: string }[]; available?: boolean }>> => apiCall('/api/ngn/banks', { method: 'GET' });
export const getMyNgn = (): Promise<Result<{ available: boolean; payout: BankPayout | null; pending: BankPayout | null }>> => apiCall('/api/me/ngn', { method: 'GET' });
export const startNgnPayout = (bankCode: string, accountNumber: string): Promise<Result<{ pending: BankPayout }>> => apiCall('/api/me/ngn/payout', { body: { bankCode, accountNumber } });
export const confirmNgnPayout = (code: string): Promise<Result<{ payout: BankPayout }>> => apiCall('/api/me/ngn/payout/confirm', { body: { code } });
export const removeNgnPayout = (): Promise<Result<{ payout: null }>> => apiCall('/api/me/ngn/payout', { method: 'DELETE' });
