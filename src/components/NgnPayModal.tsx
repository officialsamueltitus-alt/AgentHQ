import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Loader2, AlertCircle, CheckCircle2, ShieldCheck, Lock, CreditCard, Landmark, Smartphone, ArrowUpRight } from 'lucide-react';
import { ListingPost } from '../types';
import { EscrowOrder, getEscrowQuote, createEscrowOrder, getEscrowOrder, checkEscrowOrder, onEscrowOrderUpdate } from '../lib/escrow';
import { useBodyScrollLock } from '../lib/scrollLock';
import { formatMoney, parsePrice } from '../utils/currency';

interface Props {
  post?: ListingPost;
  /** Returning from Paystack (or resuming from Escrow orders): the order to show. */
  orderId?: string;
  onClose: () => void;
}

const naira = (amount: string | number) => formatMoney(Number(amount), 'NGN');
const PENDING_KEY = 'agentshq_paystack_order';

// Pay in naira (card, bank transfer or USSD) through Paystack. The money goes to AgentsHQ
// escrow, never to the seller, and is released only after delivery is confirmed.
export const NgnPayModal: React.FC<Props> = ({ post, orderId, onClose }) => {
  useBodyScrollLock(true);
  const [quote, setQuote] = useState<{ available: boolean; reason?: string; amount?: string; usd?: number; sellerName?: string } | null>(null);
  const [order, setOrder] = useState<EscrowOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const checks = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (orderId) {
        const r = await getEscrowOrder(orderId);
        if (cancelled) return;
        if (r.ok && r.order) setOrder(r.order);
        else setError(r.error || 'We could not find this order.');
        return;
      }
      if (!post) return;
      const r = await getEscrowQuote('ngn', post.id);
      if (cancelled) return;
      if (!r.ok) return setError(r.error || 'Naira payments are not available right now.');
      const q = r as unknown as { available: boolean; reason?: string; usd?: number; tokens?: Record<string, { amount: string }>; seller?: { name: string } };
      setQuote({ available: q.available, reason: q.reason, amount: q.tokens?.NGN?.amount, usd: q.usd, sellerName: q.seller?.name });
    })();
    return () => {
      cancelled = true;
    };
  }, [orderId, post]);

  // After returning from Paystack: confirm the payment with the server, then listen for pushes.
  useEffect(() => {
    if (!order || !['awaiting_payment', 'confirming'].includes(order.status)) return;
    const off = onEscrowOrderUpdate((o) => o.id === order.id && setOrder((prev) => (prev ? { ...prev, ...o } : o)));
    const t = setInterval(async () => {
      checks.current += 1;
      const r = await checkEscrowOrder(order.id);
      if (r.ok && r.order) setOrder(r.order);
      if (checks.current > 40) clearInterval(t);
    }, 4000);
    checkEscrowOrder(order.id).then((r) => r.ok && r.order && setOrder(r.order));
    return () => {
      off();
      clearInterval(t);
    };
  }, [order?.id, order?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pay = async () => {
    if (!post) return;
    setBusy(true);
    setError('');
    const r = await createEscrowOrder('ngn', post.id, 'NGN');
    if (!r.ok || !r.order?.payUrl) {
      setBusy(false);
      setError(r.error || 'We could not start the payment. Please try again.');
      return;
    }
    // Only ever leave the site for a real https checkout page (never a javascript: or other link).
    let checkout: URL | null = null;
    try {
      checkout = new URL(r.order.payUrl);
    } catch {
      checkout = null;
    }
    if (!checkout || (checkout.protocol !== 'https:' && !(checkout.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(checkout.hostname)))) {
      setBusy(false);
      setError('We could not open the payment page. Please try again.');
      return;
    }
    try {
      sessionStorage.setItem(PENDING_KEY, r.order.id);
    } catch {
      // the return link carries the order id anyway
    }
    window.location.assign(checkout.toString());
  };

  const paid = order && ['held', 'disputed', 'releasing', 'released', 'refunding', 'refunded', 'payout_failed'].includes(order.status);
  const waiting = order && ['awaiting_payment', 'confirming'].includes(order.status);
  const title = post?.title || order?.listingTitle || '';
  const listed = post?.price ? parsePrice(post.price) : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ngn-pay-title"
    >
      <div
        id="ngn-pay-modal"
        className="w-full sm:max-w-md max-h-[94dvh] detail-sheet rounded-t-[30px] sm:rounded-[30px] overflow-hidden flex flex-col mt-auto sm:my-auto animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-4 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative m-2 mb-0 rounded-[24px] px-4 pt-4 pb-4 text-white bg-[radial-gradient(130%_150%_at_0%_0%,#ff4d5e_0%,#c8102e_50%,#7a0f26_100%)] overflow-hidden">
          <div aria-hidden="true" className="glow-pulse absolute -top-16 -right-10 w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(255,77,94,0.35),transparent_65%)]" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-10 h-10 rounded-2xl bg-[#ffe4e6] text-[#e11d2e] flex items-center justify-center shrink-0 text-lg font-black">₦</span>
              <div className="min-w-0">
                <h3 id="ngn-pay-title" className="text-[17px] font-semibold tracking-[-0.02em] leading-tight">
                  {paid ? 'Payment secured in escrow' : waiting ? 'Confirming your payment' : 'Pay with NGN'}
                </h3>
                <p className="text-[11px] text-white/70 truncate">{title}</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 hover:rotate-90 flex items-center justify-center cursor-pointer shrink-0 transition-all duration-500">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!order && !error && !quote && (
            <div className="py-10 flex flex-col items-center text-slate-500 text-xs font-semibold gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
              Getting the price…
            </div>
          )}

          {!order && quote && !quote.available && <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700">{quote.reason}</div>}

          {!order && quote?.available && quote.amount && (
            <>
              <div className="text-center rise-in">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">You pay</p>
                <p className="font-display text-[40px] text-[var(--ink)]">{naira(quote.amount)}</p>
                {listed && listed.currency !== 'NGN' && <p className="text-[11px] text-slate-500">Listed at {formatMoney(listed.amount, listed.currency)}, converted at today's rate</p>}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { Icon: CreditCard, t: 'Card' },
                  { Icon: Landmark, t: 'Bank transfer' },
                  { Icon: Smartphone, t: 'USSD' },
                ].map(({ Icon, t }) => (
                  <div key={t} className="rounded-[18px] bg-white ring-1 ring-[var(--hairline)] py-2.5">
                    <Icon className="w-4 h-4 mx-auto text-brand-600" />
                    <p className="text-[10px] font-bold text-slate-600 mt-1">{t}</p>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-[20px] bg-[#0b0f19] text-white">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#ffe4e6]">You're paying</p>
                <p className="text-sm font-black mt-0.5">AgentsHQ Escrow</p>
                <p className="text-[11px] text-white/75 mt-1 leading-relaxed">
                  Not the seller. AgentsHQ holds the money{quote.sellerName ? ` for ${quote.sellerName}` : ''} and releases it only after you confirm delivery, or refunds you if something goes wrong.
                </p>
              </div>

              <button id="btn-ngn-pay" type="button" disabled={busy} onClick={pay} className="btn-cta w-full justify-between disabled:opacity-60">
                <span className="text-[15px]">{busy ? 'Opening Paystack…' : `Pay ${naira(quote.amount)}`}</span>
                <span className="cta-dot">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUpRight className="w-4 h-4" />}</span>
              </button>
              <p className="text-[10px] text-center text-slate-400 flex items-center justify-center gap-1">
                <Lock className="w-3 h-3" /> Secure checkout by Paystack ·{' '}
                <a href="/refund-policy" target="_blank" rel="noopener noreferrer" className="underline">
                  Refund policy
                </a>
              </p>
            </>
          )}

          {waiting && (
            <div className="py-6 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto" />
              <p className="text-sm font-black text-slate-900">Checking with Paystack…</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                This usually takes a few seconds. If you closed the Paystack page before paying, you can pay from <strong>Wallet → Escrow orders</strong>.
              </p>
              {order?.payUrl && (
                <a href={order.payUrl} className="inline-flex items-center gap-1.5 text-xs font-black text-brand-700 underline">
                  Continue on Paystack <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {paid && order && (
            <div className="text-center space-y-3 py-2 rise-in">
              <span className="heart-pop inline-flex w-14 h-14 rounded-full bg-[#ffe4e6] text-[#e11d2e] items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </span>
              <p className="font-display text-[28px] text-[var(--ink)]">{naira(order.amount)}</p>
              <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                Received and held safely by AgentsHQ. {order.sellerName} has been told to deliver. The money is released to them only after you confirm you received it.
              </p>
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-brand-700">
                <ShieldCheck className="w-4 h-4" /> Track it in Wallet → Escrow orders
              </div>
            </div>
          )}

          {order && ['expired', 'cancelled'].includes(order.status) && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700">This order {order.status === 'expired' ? 'expired before it was paid' : 'was cancelled'}. Nothing was charged.</div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export { PENDING_KEY as PAYSTACK_PENDING_KEY };
