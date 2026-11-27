import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ShieldCheck, Loader2, Copy, Check, ExternalLink, Wallet, Clock, AlertCircle, CheckCircle2, BadgeCheck, Smartphone } from 'lucide-react';
import { ListingPost } from '../../types';
import { useBodyScrollLock } from '../../lib/scrollLock';
import { copyText } from '../../lib/clipboard';
import { HiveMark, OrderStatusChip } from './HiveMark';
import { EscrowQuote, getKeychain, keychainTransfer, isMobileDevice } from '../../lib/hive';
import { EscrowOrder, getEscrowQuote, createEscrowOrder, getEscrowOrder, checkEscrowOrder, onEscrowOrderUpdate } from '../../lib/escrow';
import { parsePrice, formatMoney } from '../../utils/currency';

interface Props {
  // Either start from a listing (new payment) or resume an existing order.
  post?: ListingPost;
  orderId?: string;
  onClose: () => void;
  onPaid?: (order: EscrowOrder) => void;
}

const TOKENS = ['HBD', 'HIVE'] as const;
const describe = (t: string, opt?: { hiveUsd?: number; rate?: number }) =>
  t === 'HBD' ? 'Hive Backed Dollar · ≈ $1 each' : opt?.hiveUsd || opt?.rate ? `1 HIVE ≈ $${(opt.hiveUsd || opt.rate || 0).toFixed(3)}` : 'Unavailable right now';

const svgToDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

function useCountdown(until: number | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!until) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [until]);
  if (!until) return null;
  const left = Math.max(0, until - now);
  return { left, text: `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}` };
}

// Pay with Hive (HBD or HIVE) into the AgentsHQ escrow account.
export const HivePayModal: React.FC<Props> = ({ post, orderId, onClose, onPaid }) => {
  useBodyScrollLock(true);
  const [quote, setQuote] = useState<EscrowQuote | null>(null);
  const [token, setToken] = useState<string>(TOKENS[0]);
  const [keychainBusy, setKeychainBusy] = useState(false);
  const hasKeychain = useMemo(() => Boolean(getKeychain()), []);
  const [order, setOrder] = useState<EscrowOrder | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const mobile = useMemo(isMobileDevice, []);

  // Load the quote (new payment) or the existing order (resume).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (orderId) {
        const r = await getEscrowOrder(orderId);
        if (cancelled) return;
        if (r.ok && r.order) {
          setOrder(r.order);
          setQr(r.qr || null);
        } else setError(r.error || 'Could not load this payment.');
      } else if (post) {
        const r = await getEscrowQuote('hive', post.id);
        if (cancelled) return;
        if (r.ok) {
          setQuote(r as EscrowQuote);
          if (r.tokens && !r.tokens[TOKENS[0]] && r.tokens[TOKENS[1]]) setToken(TOKENS[1]);
        } else setError(r.error || 'Could not load payment options.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orderId, post]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const applyOrder = useCallback(
    (next: EscrowOrder) => {
      setOrder((prev) => {
        if (prev && prev.status !== 'held' && next.status === 'held') onPaid?.(next);
        return { ...next, payUrl: next.payUrl ?? prev?.payUrl ?? null };
      });
    },
    [onPaid]
  );

  // While waiting: ask the server to look on-chain every few seconds, and listen for pushes.
  const waiting = order && (order.status === 'awaiting_payment' || order.status === 'confirming');
  useEffect(() => {
    if (!order || !waiting) return;
    const t = setInterval(async () => {
      const r = await checkEscrowOrder(order.id);
      if (r.ok && r.order) applyOrder(r.order);
    }, 4000);
    const off = onEscrowOrderUpdate((o) => o.id === order.id && applyOrder(o));
    return () => {
      clearInterval(t);
      off();
    };
  }, [order?.id, waiting, applyOrder]); // eslint-disable-line react-hooks/exhaustive-deps

  const countdown = useCountdown(order && waiting ? order.quoteExpiresAt : null);
  const quoteExpired = Boolean(countdown && countdown.left === 0 && order?.status === 'awaiting_payment');

  const start = async () => {
    if (!post) return;
    setBusy(true);
    setError('');
    const r = await createEscrowOrder('hive', post.id, token);
    setBusy(false);
    if (r.ok && r.order) {
      setOrder(r.order);
      setQr(r.qr || null);
    } else setError(r.error || 'Could not start the payment.');
  };

  const newQuote = async () => {
    // (Unpaid requests simply expire; nobody but an admin can cancel an order.)
    setOrder(null);
    setQr(null);
    if (post) {
      const r = await getEscrowQuote('hive', post.id);
      if (r.ok) setQuote(r as EscrowQuote);
    } else onClose();
  };

  const copy = async (text: string, key: string) => {
    if (await copyText(text)) {
      setCopied(key);
      setTimeout(() => setCopied(null), 1800);
    }
  };

  const title = order?.listingTitle || post?.title || '';
  const paid = order && !['awaiting_payment', 'confirming', 'expired', 'cancelled'].includes(order.status);

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hive-pay-title"
    >
      <div
        id="hive-pay-modal"
        className="w-full sm:max-w-md max-h-[94dvh] detail-sheet rounded-t-[30px] sm:rounded-[30px] overflow-hidden flex flex-col mt-auto sm:my-auto animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-4 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative m-2 mb-0 rounded-[24px] px-4 pt-4 pb-4 text-white bg-[radial-gradient(120%_140%_at_0%_0%,#c8102e_0%,#3b0a14_45%,#0b0f19_100%)] overflow-hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <HiveMark tone="black" className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h3 id="hive-pay-title" className="text-[17px] font-semibold tracking-[-0.02em] leading-tight">
                  {paid ? 'Payment secured in escrow' : 'Pay with Hive'}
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

          {/* ---------- choose token ---------- */}
          {!order && !error && !quote && (
            <div className="py-10 flex flex-col items-center text-slate-500 text-xs font-semibold gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#E31337]" />
              Getting the live price…
            </div>
          )}

          {!order && quote && !quote.available && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700">{quote.reason}</div>
          )}

          {!order && quote?.available && quote.tokens && (
            <>
              <div className="text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total</p>
                <p className="text-3xl font-black text-slate-900 tracking-tight">${quote.usd?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                {post?.price && (
                  <p className="text-[11px] text-slate-500">
                    Listed at {(() => {
                      const p = parsePrice(post.price);
                      return p ? formatMoney(p.amount, p.currency) : post.price;
                    })()}
                  </p>
                )}
              </div>

              <div role="radiogroup" aria-label="Pay with" className="grid grid-cols-2 gap-2.5">
                {TOKENS.map((t) => {
                  const opt = quote.tokens![t];
                  const selected = token === t;
                  return (
                    <button
                      key={t}
                      id={`hive-token-${t.toLowerCase()}`}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={!opt}
                      onClick={() => setToken(t)}
                      className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        selected ? 'border-[#E31337] bg-rose-50 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        <span className="text-sm font-black text-slate-900">{t}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#E31337]" />}
                      </span>
                      <span className="block text-base font-black text-slate-900 mt-1 break-all">{opt ? `${opt.amount}` : '—'}</span>
                      <span className="block text-[10px] text-slate-500 mt-0.5">
                        {describe(t, opt)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {quote.seller && (
                <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Held by AgentsHQ Escrow for</p>
                    <p className="text-sm font-black text-slate-900 truncate">{quote.seller.name}</p>
                    <p className="text-[11px] text-slate-500">Released only after delivery is confirmed</p>
                  </div>
                  {quote.seller.ownershipVerified ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-full shrink-0">
                      <BadgeCheck className="w-3.5 h-3.5" /> Wallet verified
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-1 rounded-full shrink-0">Email-confirmed wallet</span>
                  )}
                </div>
              )}

              <ul className="space-y-1.5 text-[11px] text-slate-600">
                <li className="flex gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-800">Buyer protection:</strong> your payment goes into the AgentsHQ escrow, not to the seller. It's released only after you confirm delivery and an
                    AgentsHQ admin approves, or refunded if something goes wrong.{' '}
                    <a href="/refund-policy" target="_blank" rel="noopener noreferrer" className="font-bold text-slate-800 underline underline-offset-2">
                      Refund policy
                    </a>
                  </span>
                </li>
                <li className="flex gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  You can report a problem or open a dispute at any time. AgentsHQ will never ask for your seed phrase or private keys.
                </li>
              </ul>

              <button
                id="btn-hive-continue"
                type="button"
                onClick={start}
                disabled={busy || !quote.tokens[token]}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-black shadow-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <HiveMark className="w-4 h-4 [&_path]:fill-white" />}
                {busy ? 'Preparing…' : `Pay ${quote.tokens[token]?.amount || ''} ${token}`}
              </button>
            </>
          )}

          {/* ---------- pay ---------- */}
          {order && !paid && (
            <>
              <div className="flex items-center justify-between">
                <OrderStatusChip status={order.status} />
                {countdown && order.status === 'awaiting_payment' && (
                  <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${countdown.left < 120000 ? 'text-brand-600' : 'text-slate-500'}`}>
                    <Clock className="w-3.5 h-3.5" /> Price locked {countdown.text}
                  </span>
                )}
              </div>

              <div className="text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Send exactly</p>
                <button type="button" onClick={() => copy(order.amount, 'amount')} className="inline-flex items-center gap-2 cursor-pointer group" title="Copy amount">
                  <span className="text-3xl font-black text-slate-900 tracking-tight">
                    {order.amount} <span className="text-[#E31337]">{order.token}</span>
                  </span>
                  {copied === 'amount' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />}
                </button>
                <p className="text-[11px] text-slate-500">≈ ${order.usd.toFixed(2)}</p>
              </div>

              {quoteExpired ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
                  <p className="text-sm font-black text-amber-900">This price quote has expired</p>
                  <p className="text-[11px] text-amber-800">If you already paid, keep this open: we'll still find it. Otherwise get a fresh price.</p>
                  <button type="button" onClick={newQuote} className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black cursor-pointer">
                    Get a new price
                  </button>
                </div>
              ) : (
                <>
                  {hasKeychain && order.memo && (
                    <button
                      id="btn-hive-keychain"
                      type="button"
                      disabled={keychainBusy}
                      onClick={async () => {
                        setKeychainBusy(true);
                        setError('');
                        try {
                          await keychainTransfer(order.recipient, order.amount, order.token, order.memo!);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'The transfer was cancelled.');
                        } finally {
                          setKeychainBusy(false);
                        }
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#E31337] hover:bg-[#c50f2f] text-white text-sm font-black shadow-lg transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {keychainBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <HiveMark className="w-4 h-4 [&_path]:fill-white" />} Pay with Hive Keychain
                    </button>
                  )}
                  {order.payUrl && (
                    <a
                      id="btn-open-wallet"
                      href={order.payUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-black shadow-lg transition-colors ${
                        mobile ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-white border-2 border-slate-900 text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Wallet className="w-4 h-4" /> Pay with HiveSigner
                    </a>
                  )}
                  {qr && (
                    <div className="flex flex-col items-center gap-2">
                      <div className="p-3 rounded-3xl bg-white border border-slate-200 shadow-sm">
                        <img id="hive-pay-qr" src={svgToDataUrl(qr)} alt="HiveSigner QR code" className="w-52 h-52 sm:w-56 sm:h-56" />
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5" /> Scan with your phone (opens HiveSigner)
                      </p>
                    </div>
                  )}
                </>
              )}

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-500">To AgentsHQ Escrow</span>
                  <button type="button" onClick={() => copy(order.recipient, 'to')} className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-slate-800 cursor-pointer">
                    @{order.recipient} {copied === 'to' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-slate-400" />}
                  </button>
                </div>
                {order.memo && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500">Memo (required)</span>
                    <button type="button" onClick={() => copy(order.memo!, 'memo')} className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-slate-800 cursor-pointer">
                      {order.memo} {copied === 'memo' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    </button>
                  </div>
                )}
                <p className="text-[10px] text-slate-500">
                  Sending by hand? Use exactly this amount, account and memo: the memo is how your payment is matched to this order.
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-600" aria-live="polite">
                <Loader2 className="w-4 h-4 animate-spin text-[#E31337]" />
                {order.status === 'confirming' ? 'Payment seen, waiting for Hive to make it final…' : 'Waiting for your payment…'}
              </div>

              <p className="text-[10px] text-center text-slate-400">Funds are held in escrow for {order.sellerName} until delivery is confirmed.</p>
            </>
          )}

          {/* ---------- paid ---------- */}
          {order && paid && (
            <div className="text-center space-y-3 py-2">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-in zoom-in-50 duration-300">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <div>
                <p className="text-xl font-black text-slate-900">
                  {order.amount} {order.token} secured
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Confirmed on Hive and held safely in AgentsHQ escrow. {order.sellerName} has been told to deliver. The money is released to them only after you confirm
                  delivery and an admin approves.
                </p>
              </div>
              {order.explorer && (
                <a href={order.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-black text-[#E31337] hover:underline">
                  View transaction on HiveHub <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <p className="text-[11px] text-slate-500">Track it, confirm delivery or report a problem under Wallet → Escrow orders.</p>
              <button type="button" onClick={onClose} className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-black cursor-pointer">
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
