import React, { useEffect, useState } from 'react';
import { Loader2, ExternalLink, ChevronDown, Truck, PackageCheck, PackageX, Link2, RefreshCw, ShieldAlert, Send, ShieldCheck, Lock } from 'lucide-react';
import { EscrowOrder, listEscrowOrders, confirmEscrowOrder, openEscrowDispute, sendEscrowMessage, onEscrowOrderUpdate } from '../../lib/escrow';
import { OrderStatusChip, HiveMark } from './HiveMark';
import { HivePayModal } from './HivePayModal';
import { NgnPayModal } from '../NgnPayModal';
import { formatMoney } from '../../utils/currency';

const STEPS: { types: string[]; label: string }[] = [
  { types: ['created'], label: 'Order placed' },
  { types: ['held'], label: 'Paid · held in AgentsHQ escrow' },
  { types: ['seller_sent', 'seller_delivered'], label: 'Seller sent / delivered' },
  { types: ['buyer_received'], label: 'Buyer confirmed receipt' },
  { types: ['released', 'refunded'], label: 'Admin released / refunded' },
];

const EVENT_LABEL: Record<string, string> = {
  dispute: 'Dispute opened',
  buyer_not_received: 'Buyer reported not received',
  approval: 'First admin approval',
  releasing: 'Release approved',
  refunding: 'Refund approved',
  payout_failed: 'Payout retry needed',
  cancelled: 'Cancelled by AgentsHQ',
};

const when = (ms: number) => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// Purchases and sales (paid in naira or Hive), held in AgentsHQ escrow until an admin releases them.
export const EscrowOrders: React.FC = () => {
  const [orders, setOrders] = useState<EscrowOrder[] | null>(null);
  const [tab, setTab] = useState<'all' | 'buyer' | 'seller'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [disputeFor, setDisputeFor] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeMsg, setDisputeMsg] = useState('');
  const [reply, setReply] = useState('');
  const [resume, setResume] = useState<EscrowOrder | null>(null);

  const load = async () => {
    const r = await listEscrowOrders();
    if (r.ok) setOrders(r.orders || []);
    else setError(r.error || 'Could not load your orders.');
  };
  useEffect(() => {
    load();
    return onEscrowOrderUpdate((next) => {
      setOrders((prev) => (prev ? (prev.some((p) => p.id === next.id) ? prev.map((p) => (p.id === next.id ? { ...p, ...next } : p)) : [next, ...prev]) : prev));
    });
  }, []);

  const act = async (id: string, fn: () => Promise<{ ok: boolean; error?: string; order?: EscrowOrder }>) => {
    setBusy(id);
    setError('');
    const r = await fn();
    setBusy(null);
    if (r.ok && r.order) {
      setOrders((prev) => prev && prev.map((p) => (p.id === id ? r.order! : p)));
      return true;
    }
    setError(r.error || 'That did not work. Please try again.');
    return false;
  };

  const shown = (orders || []).filter((o) => tab === 'all' || o.role === tab);

  return (
    <div id="escrow-orders" className="rounded-[26px] bg-white ring-1 ring-[var(--hairline)] shadow-[0_18px_40px_-32px_rgba(15,23,42,0.5)] overflow-hidden">
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-[var(--hairline)]">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-2xl bg-[#0b0f19] flex items-center justify-center">
            <Lock className="w-4 h-4 text-white" />
          </span>
          <div>
            <p className="text-[15px] font-semibold tracking-[-0.02em] text-slate-900 leading-tight">Escrow orders</p>
            <p className="text-[11px] text-slate-500">
              Protected by AgentsHQ escrow ·{' '}
              <a href="/refund-policy" target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
                Refund policy
              </a>
            </p>
          </div>
        </div>
        <button type="button" onClick={load} aria-label="Refresh" className="w-9 h-9 rounded-full ring-1 ring-[var(--hairline)] hover:bg-slate-50 flex items-center justify-center cursor-pointer transition-transform hover:rotate-90 duration-500">
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
        </button>
      </div>

      <div className="px-4 pt-3">
        <div className="segmented inline-flex" role="group" aria-label="Order type">
        {(['all', 'buyer', 'seller'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className="cursor-pointer"
          >
            {t === 'all' ? 'All' : t === 'buyer' ? 'Purchases' : 'Sales'}
          </button>
        ))}
        </div>
      </div>

      <div className="p-4 space-y-2.5">
        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        {!orders && <div className="h-20 rounded-[20px] bg-slate-100 animate-pulse" />}
        {orders && !shown.length && <p className="text-[13px] text-slate-500 text-center py-6">No escrow orders yet.</p>}

        {shown.map((o) => {
          const expanded = open === o.id;
          const done = new Set<string>(o.events.map((e) => e.type));
          const active = ['held', 'disputed'].includes(o.status);
          const extra = o.events.filter((e) => EVENT_LABEL[e.type]);
          // Furthest step reached, for the progress bar on the closed card.
          const stage = STEPS.reduce((acc, st, n) => (st.types.some((t) => done.has(t)) ? n : acc), 0);
          return (
            <div key={o.id} className={`escrow-order rounded-[20px] ring-1 bg-white overflow-hidden transition-shadow duration-500 ${expanded ? 'ring-slate-300 shadow-[0_18px_36px_-26px_rgba(15,23,42,0.6)]' : 'ring-[var(--hairline)]'}`}>
              <button type="button" onClick={() => setOpen(expanded ? null : o.id)} aria-expanded={expanded} className="w-full flex items-center gap-3 p-3 text-left cursor-pointer hover:bg-slate-50/70 transition-colors">
                {o.listingImage ? <img src={o.listingImage} alt="" className="w-14 h-14 rounded-2xl object-cover shrink-0" loading="lazy" decoding="async" /> : <span className="w-14 h-14 rounded-2xl bg-slate-100 shrink-0" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold tracking-[-0.01em] text-slate-900 truncate">{o.listingTitle}</span>
                  <span className="block text-[11px] text-slate-500 truncate">
                    {o.role === 'buyer' ? `From ${o.sellerName}` : `To ${o.buyerName}`} · {o.token === 'NGN' ? formatMoney(Number(o.amount), 'NGN') : `${o.amount} ${o.token}`}
                  </span>
                  <span className="flex items-center gap-1.5 mt-1">
                    <OrderStatusChip status={o.status} />
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                      {o.chain === 'ngn' ? <span className="font-black">₦</span> : <HiveMark className="w-3 h-3" />}
                      {o.chain === 'ngn' ? 'Naira' : 'Hive'}
                    </span>
                  </span>
                  {/* Progress: placed → paid → sent → received → settled */}
                  <span className="flex items-center gap-1 mt-2" aria-label={`Step ${stage + 1} of 5`}>
                    {[0, 1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        style={{ transitionDelay: `${n * 80}ms` }}
                        className={`h-1 flex-1 rounded-full transition-colors duration-500 ${n <= stage ? (o.status === 'refunded' || o.status === 'disputed' ? 'bg-amber-500' : 'bg-[#e11d2e]') : 'bg-slate-200'}`}
                      />
                    ))}
                  </span>
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${expanded ? 'rotate-180' : ''}`} />
              </button>

              {expanded && (
                <div className="px-3 pb-3 space-y-3">
                  {active && (
                    <div className="flex items-start gap-2 p-3 rounded-2xl bg-brand-500/[0.06] ring-1 ring-brand-500/15 text-[11.5px] text-slate-700">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-brand-600" />
                      <span>
                        {o.role === 'buyer'
                          ? 'Your money is held safely by AgentsHQ. It goes to the seller only after you confirm delivery and an admin approves, or back to you if there is a problem.'
                          : 'The buyer has paid and the money is held by AgentsHQ. Deliver the item, mark it sent, and the admin releases it to you once the buyer confirms.'}
                      </span>
                    </div>
                  )}

                  {o.role === 'seller' && o.platformFee && (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700">
                      AgentsHQ fee: <strong>${o.platformFee.usd}</strong> ({o.platformFee.amount} {o.platformFee.token}) per sale
                      {o.sellerReceives && (
                        <>
                          {' '}· you receive <strong>{o.sellerReceives} {o.token}</strong> when it's released
                        </>
                      )}
                    </div>
                  )}

                  {o.referral && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
                      {o.role === 'buyer' ? (
                        <span>Referred by <strong>{o.referral.name}</strong>.</span>
                      ) : (
                        <span>
                          Referred by <strong>{o.referral.name}</strong> · commission {o.referral.commissionLabel} ({o.referral.amount} {o.referral.token}) ·{' '}
                          {o.referral.status === 'paid' ? (
                            <>
                              paid automatically from this sale
                              {o.referral.explorer && (
                                <a href={o.referral.explorer} target="_blank" rel="noopener noreferrer" className="ml-1 font-bold underline">
                                  tx
                                </a>
                              )}
                            </>
                          ) : o.referral.status === 'pending' ? (
                            'paid to them automatically when the sale is released (deducted from your payout)'
                          ) : (
                            o.referral.note || 'not payable, so it stays with you'
                          )}
                        </span>
                      )}
                    </div>
                  )}

                  <ol className="relative ml-2 border-l-2 border-slate-100 space-y-2.5 pt-1">
                    {STEPS.map((s) => {
                      const evs = o.events.filter((e) => s.types.includes(e.type));
                      const hit = s.types.some((t) => done.has(t));
                      return (
                        <li key={s.label} className="pl-4 relative">
                          <span className={`absolute -left-[7px] top-0.5 w-3 h-3 rounded-full border-2 transition-colors duration-500 ${hit ? 'bg-[#e11d2e] border-[#e11d2e] shadow-[0_0_0_4px_rgba(225,29,46,0.15)]' : 'bg-white border-slate-300'}`} />
                          <p className={`text-[12px] font-semibold ${hit ? 'text-slate-900' : 'text-slate-400'}`}>{s.label}</p>
                          {evs.map((ev, i) => (
                            <p key={i} className="text-[10px] text-slate-500 flex flex-wrap items-center gap-x-2">
                              {when(ev.at)}
                              {ev.type === 'refunded' && <span className="font-bold text-slate-700">Refunded to buyer</span>}
                              {ev.note && <span className="text-slate-700">“{ev.note}”</span>}
                              {ev.explorer && (
                                <a href={ev.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-violet-700 hover:underline">
                                  Transaction <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                              {ev.anchorExplorer && (
                                <a href={ev.anchorExplorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-emerald-700 hover:underline">
                                  <Link2 className="w-2.5 h-2.5" /> On-chain record
                                </a>
                              )}
                            </p>
                          ))}
                        </li>
                      );
                    })}
                  </ol>
                  {extra.length > 0 && (
                    <ul className="space-y-0.5">
                      {extra.map((e, i) => (
                        <li key={i} className="text-[10px] text-slate-500">
                          <span className="font-bold text-slate-700">{EVENT_LABEL[e.type]}</span> · {when(e.at)}
                          {e.note ? ` · “${e.note}”` : ''}
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Dispute thread */}
                  {o.dispute && (
                    <div className="rounded-xl border border-red-200 bg-red-50/60 p-2.5 space-y-2">
                      <p className="text-[11px] font-black text-red-800 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" /> Dispute: {o.dispute.reason}
                      </p>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {o.dispute.messages.map((m, i) => (
                          <div key={i} className={`text-[11px] p-2 rounded-lg ${m.from === 'admin' ? 'bg-slate-900 text-white' : m.from === o.role ? 'bg-white border border-slate-200 ml-6' : 'bg-white/70 border border-slate-200 mr-6'}`}>
                            <span className="font-black">{m.from === 'admin' ? 'AgentsHQ Support' : m.name}</span>
                            <span className="opacity-60"> · {when(m.at)}</span>
                            <p className="mt-0.5 whitespace-pre-wrap break-words">{m.text}</p>
                          </div>
                        ))}
                        {!o.dispute.messages.length && <p className="text-[10px] text-red-700">An admin will review this. Add details or evidence below.</p>}
                      </div>
                      {active && (
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={reply}
                            onChange={(e) => setReply(e.target.value)}
                            maxLength={1000}
                            placeholder="Write to the other party and AgentsHQ…"
                            className="flex-1 min-w-0 text-xs glass-input rounded-lg px-2.5 py-2 text-slate-900"
                          />
                          <button
                            type="button"
                            aria-label="Send message"
                            disabled={!reply.trim() || busy === o.id}
                            onClick={async () => {
                              if (await act(o.id, () => sendEscrowMessage(o.id, reply.trim()))) setReply('');
                            }}
                            className="w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center cursor-pointer disabled:opacity-50"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions (nobody can cancel; only admins move money) */}
                  {active && o.role === 'buyer' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busy === o.id || o.buyerConfirmation?.status === 'received'}
                        onClick={() => act(o.id, () => confirmEscrowOrder(o.id, 'received'))}
                        className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        <PackageCheck className="w-3.5 h-3.5" /> {o.buyerConfirmation?.status === 'received' ? 'Marked received' : 'I received it'}
                      </button>
                      <button
                        type="button"
                        disabled={busy === o.id || o.buyerConfirmation?.status === 'not_received'}
                        onClick={() => act(o.id, () => confirmEscrowOrder(o.id, 'not_received'))}
                        className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-white ring-1 ring-red-200 text-red-700 hover:bg-red-50 text-[12.5px] font-semibold cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        <PackageX className="w-3.5 h-3.5" /> Not received
                      </button>
                    </div>
                  )}
                  {active && o.role === 'seller' && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={280}
                        placeholder="Optional: courier, tracking number or pickup note"
                        className="w-full text-[13px] glass-input rounded-full px-4 h-11 text-slate-900"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={busy === o.id}
                          onClick={() => act(o.id, () => confirmEscrowOrder(o.id, 'sent', note)).then((ok) => ok && setNote(''))}
                          className="btn-ink inline-flex items-center justify-center gap-1.5 h-11 rounded-full text-[12.5px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <Truck className="w-3.5 h-3.5" /> Mark sent
                        </button>
                        <button
                          type="button"
                          disabled={busy === o.id}
                          onClick={() => act(o.id, () => confirmEscrowOrder(o.id, 'delivered', note)).then((ok) => ok && setNote(''))}
                          className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-white ring-1 ring-[var(--hairline)] text-slate-800 hover:bg-slate-50 text-[12.5px] font-semibold cursor-pointer disabled:opacity-50 transition-colors"
                        >
                          <PackageCheck className="w-3.5 h-3.5" /> Mark delivered
                        </button>
                      </div>
                    </div>
                  )}
                  {o.status === 'held' && (
                    disputeFor === o.id ? (
                      <div className="space-y-2 p-2.5 rounded-xl border border-red-200 bg-red-50/50">
                        <select value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} className="w-full text-xs glass-input rounded-lg px-2.5 py-2 text-slate-900">
                          <option value="">What went wrong?</option>
                          {(o.role === 'buyer'
                            ? ['Item not as described', 'Item damaged', 'Wrong item', 'Seller not responding', 'Other']
                            : ['Buyer not responding', 'Buyer refuses delivery', 'Buyer claims falsely', 'Other']
                          ).map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                        <textarea
                          rows={2}
                          value={disputeMsg}
                          onChange={(e) => setDisputeMsg(e.target.value)}
                          maxLength={1000}
                          placeholder="Explain what happened (the other party and AgentsHQ will see this)"
                          className="w-full text-xs glass-input rounded-lg p-2.5 text-slate-900"
                        />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setDisputeFor(null)} className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-[11px] font-bold cursor-pointer">
                            Back
                          </button>
                          <button
                            type="button"
                            disabled={!disputeReason || busy === o.id}
                            onClick={async () => {
                              if (await act(o.id, () => openEscrowDispute(o.id, disputeReason, disputeMsg))) {
                                setDisputeFor(null);
                                setDisputeReason('');
                                setDisputeMsg('');
                              }
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                          >
                            {busy === o.id && <Loader2 className="w-3 h-3 animate-spin" />} Open dispute
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setDisputeFor(o.id)} className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-full text-[12px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer transition-colors">
                        <ShieldAlert className="w-3.5 h-3.5" /> Report a problem / open dispute
                      </button>
                    )
                  )}
                  {o.role === 'buyer' && (o.status === 'awaiting_payment' || o.status === 'confirming') && (
                    <button type="button" onClick={() => setResume(o)} className="glass-button-primary w-full h-11 rounded-full text-white text-[13px] font-semibold cursor-pointer">
                      {o.status === 'confirming' ? 'View payment' : 'Continue payment'}
                    </button>
                  )}
                  {o.resolution && (
                    <p className="text-[10px] text-slate-500">
                      {o.resolution.action === 'release' ? 'Released' : o.resolution.action === 'refund' ? 'Refunded' : 'Closed'} by AgentsHQ · {when(o.resolution.at)}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {resume && resume.chain === 'ngn' && <NgnPayModal orderId={resume.id} onClose={() => { setResume(null); load(); }} />}
      {resume && resume.chain !== 'ngn' && (
        <HivePayModal
          orderId={resume.id}
          onClose={() => {
            setResume(null);
            load();
          }}
        />
      )}
    </div>
  );
};
