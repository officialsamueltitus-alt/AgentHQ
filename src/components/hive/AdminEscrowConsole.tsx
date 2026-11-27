import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ShieldCheck, Loader2, RefreshCw, ExternalLink, AlertTriangle, Lock, Send, ScrollText, Banknote, Undo2, Ban, KeyRound, ChevronDown } from 'lucide-react';
import { useBodyScrollLock } from '../../lib/scrollLock';
import { EscrowOrder, adminListEscrow, adminEscrowOverview, adminEscrowAudit, adminRequestCode, adminApprove, adminMessage, CHAIN_LABEL } from '../../lib/escrow';
import { formatMoney } from '../../utils/currency';
import { OrderStatusChip, HiveMark } from './HiveMark';

type Action = 'release' | 'refund' | 'cancel';
// "150000.00 NGN" → "₦150,000"; Hive amounts stay as they are.
const amt = (v?: string | null) => {
  if (!v) return '—';
  const m = /^([\d.]+) NGN$/.exec(v);
  return m ? formatMoney(Number(m[1]), 'NGN') : v;
};
const when = (ms?: number | null) => (ms ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');

// AgentsHQ admin escrow console. Only admins can open it (the server enforces this on every call).
// Every money action needs a one-time code emailed to the admin; big orders need two admins.
export const AdminEscrowConsole: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  useBodyScrollLock(true);
  const [tab, setTab] = useState<'open' | 'disputed' | 'all' | 'audit'>('open');
  const [orders, setOrders] = useState<EscrowOrder[] | null>(null);
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof adminEscrowOverview>> | null>(null);
  const [audit, setAudit] = useState<{ id: string; at: number; action: string; adminEmail?: string; orderId?: string; detail?: string; txId?: string }[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [flow, setFlow] = useState<{ orderId: string; action: Action; step: 'confirm' | 'code'; reason: string; code: string; sentTo?: string; transferRef: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setError('');
    if (tab === 'audit') {
      const r = await adminEscrowAudit();
      if (r.ok) setAudit(r.entries || []);
      else setError(r.error || 'Could not load the audit log.');
    } else {
      setOrders(null);
      const r = await adminListEscrow(tab === 'open' ? 'open' : tab === 'disputed' ? 'disputed' : 'all');
      if (r.ok) setOrders(r.orders || []);
      else setError(r.error || 'Could not load orders.');
    }
    adminEscrowOverview().then(setOverview);
  };
  useEffect(() => {
    load();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !flow && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, flow]);

  const replace = (o: EscrowOrder) => setOrders((prev) => prev && prev.map((p) => (p.id === o.id ? o : p)));

  const startFlow = (o: EscrowOrder, action: Action) => {
    setNotice('');
    setError('');
    setFlow({ orderId: o.id, action, step: 'confirm', reason: '', code: '', transferRef: '' });
  };

  const sendCode = async () => {
    if (!flow) return;
    setBusy(true);
    setError('');
    const r = await adminRequestCode(flow.orderId, flow.action);
    setBusy(false);
    if (r.ok) setFlow({ ...flow, step: 'code', sentTo: r.sentTo });
    else setError(r.error || 'Could not send the code.');
  };

  const approve = async () => {
    if (!flow) return;
    setBusy(true);
    setError('');
    const r = await adminApprove(flow.orderId, flow.action, flow.code, flow.reason, flow.transferRef.trim());
    setBusy(false);
    if (r.order) replace(r.order);
    if (r.ok) {
      setFlow(null);
      const manual = orders?.find((o) => o.id === flow.orderId)?.manualRelease;
      setNotice(
        r.pendingSecondApproval
          ? 'Approved. A second admin must also approve this one.'
          : r.note ||
              (flow.action === 'cancel'
                ? 'Order cancelled.'
                : manual
                  ? flow.action === 'release'
                    ? 'Release recorded with your bank transfer reference.'
                    : 'Refund sent to Paystack. It completes when Paystack processes it.'
                  : 'Payout sent. It will show as completed once confirmed on-chain.')
      );
    } else setError(r.error || 'Not approved.');
  };

  const flowOrder = flow && orders ? orders.find((o) => o.id === flow.orderId) : null;
  // Where the money goes, in words, before an admin approves.
  const destination = (o: EscrowOrder, action: Action) => {
    if (o.manualRelease && o.summary) {
      const s = o.summary;
      if (action === 'refund') return `${amt(s.total)} back to ${s.paidBy.name} through Paystack (to the card or bank they paid with).`;
      if (action === 'release') {
        const parts = [`Transfer ${amt(s.sellerReceives)} to ${s.payTo.name}: ${s.payTo.destination || 'no bank account'}`];
        if (s.commission && s.commission.destination) parts.push(`Transfer ${amt(s.commission.amount)} commission to ${s.commission.to}: ${s.commission.destination}`);
        if (s.platformFee) parts.push(`${amt(s.platformFee)} platform fee stays in the AgentsHQ balance`);
        return `${parts.join('. ')}. Make the transfer(s) from the AgentsHQ account first, then enter the reference below.`;
      }
    }
    if (action === 'refund') return `${o.paidAmount || o.amount} ${o.token} → buyer ${o.buyerName} (${o.payer || '—'})`;
    if (action !== 'release') return 'Close this unpaid order (no money moves)';
    const parts = [`seller ${o.sellerName} (${o.sellerPayout?.display || '—'}) gets ${o.sellerReceives || o.amount} ${o.token}`];
    if (o.referral && o.referral.status === 'pending') parts.push(`referrer ${o.referral.name} (${o.referral.display || '—'}) gets ${o.referral.amount} ${o.token} commission`);
    if (o.platformFee) parts.push(`$${o.platformFee.usd} platform fee (${o.platformFee.amount} ${o.token}) ${o.platformFee.to ? `→ @${o.platformFee.to}` : 'stays in the escrow account (no fee account set yet)'}`);
    return `${o.amount} ${o.token} total: ${parts.join('; ')}. One transaction.`;
  };

  return createPortal(
    <div className="fixed inset-0 z-[140] flex items-stretch sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150" role="dialog" aria-modal="true" aria-label="Escrow admin">
      <div id="admin-escrow-console" className="detail-sheet w-full sm:max-w-3xl sm:rounded-[32px] overflow-hidden flex flex-col max-h-[100dvh] sm:max-h-[92dvh] animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
        <div className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-4 bg-[radial-gradient(120%_160%_at_0%_0%,#c8102e_0%,#3b0a14_45%,#0b0f19_100%)] text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-[#ffe4e6]" />
              </span>
              <div>
                <h3 className="font-display text-[22px] leading-tight">Escrow admin</h3>
                <p className="text-[11px] text-white/60">Every action needs an emailed code · fully audit-logged</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 hover:rotate-90 flex items-center justify-center cursor-pointer transition-all duration-500">
              <X className="w-4 h-4" />
            </button>
          </div>
          {overview?.ok && (
            <div className="grid grid-cols-4 gap-2 mt-4">
              {[
                { k: 'Held', v: overview.counts?.held ?? 0 },
                { k: 'Disputes', v: overview.counts?.disputed ?? 0 },
                { k: 'Retry needed', v: overview.counts?.payout_failed ?? 0 },
                { k: 'In flight', v: (overview.counts?.releasing ?? 0) + (overview.counts?.refunding ?? 0) },
              ].map((s) => (
                <div key={s.k} className="rounded-2xl bg-white/[0.07] border border-white/10 px-2.5 py-2 min-w-0">
                  <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-white/50 font-bold truncate">{s.k}</p>
                  <p className="text-lg sm:text-xl font-black">{s.v}</p>
                </div>
              ))}
              {Object.entries(overview.balances || {}).map(([chain, b]) =>
                b && !('error' in b) ? (
                  <div key={chain} className="col-span-4 rounded-2xl bg-white/[0.07] border border-white/10 px-3 py-2 flex items-center gap-2">
                    {chain === 'ngn' ? <span className="text-xs font-black text-[#ffe4e6]">₦</span> : <HiveMark className="w-4 h-4" />}
                    <span className="text-[11px] text-white/80 font-bold truncate">
                      {chain === 'ngn' ? 'Paystack balance' : 'Hive escrow'}: {Object.entries(b).filter(([k]) => !['address', 'account'].includes(k)).map(([k, v]) => `${v} ${k}`).join(' · ')}
                    </span>
                  </div>
                ) : null
              )}
            </div>
          )}
        </div>

        <div className="px-4 pt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              ['open', 'Needs action'],
              ['disputed', 'Disputes'],
              ['all', 'All orders'],
              ['audit', 'Audit log'],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-black cursor-pointer ${tab === k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
              {label}
            </button>
          ))}
          <button type="button" onClick={load} aria-label="Refresh" className="ml-auto shrink-0 w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">{error}</div>}
          {notice && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">{notice}</div>}

          {tab === 'audit' ? (
            audit ? (
              <ul className="space-y-1.5">
                {audit.map((e) => (
                  <li key={e.id} className="p-2.5 rounded-xl bg-white border border-slate-200 text-[11px]">
                    <span className="font-black text-slate-900">{e.action}</span> <span className="text-slate-500">· {when(e.at)}</span>
                    <p className="text-slate-600">
                      {e.adminEmail || 'system'}
                      {e.orderId ? ` · order ${e.orderId}` : ''}
                    </p>
                    {e.detail && <p className="text-slate-700 break-words">{e.detail}</p>}
                    {e.txId && <p className="font-mono text-[10px] text-slate-400 break-all">tx {e.txId}</p>}
                  </li>
                ))}
                {!audit.length && <p className="text-xs text-slate-500 text-center py-6">No entries yet.</p>}
              </ul>
            ) : (
              <div className="h-20 rounded-2xl bg-slate-200/60 animate-pulse" />
            )
          ) : (
            <>
              {!orders && <div className="h-20 rounded-2xl bg-slate-200/60 animate-pulse" />}
              {orders && !orders.length && <p className="text-xs text-slate-500 text-center py-10">Nothing here. All clear.</p>}
              {orders?.map((o) => {
                const expanded = open === o.id;
                const canMoney = ['held', 'disputed', 'payout_failed'].includes(o.status);
                const cooldown = o.releaseAvailableAt && o.releaseAvailableAt > Date.now();
                return (
                  <div key={o.id} className="admin-order rounded-2xl bg-white border border-slate-200 overflow-hidden">
                    <button type="button" onClick={() => setOpen(expanded ? null : o.id)} className="w-full flex items-center gap-3 p-3 text-left cursor-pointer hover:bg-slate-50">
                      {o.listingImage ? <img src={o.listingImage} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" /> : <span className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-black text-slate-900 truncate">{o.listingTitle}</span>
                        <span className="block text-[11px] text-slate-500 truncate">
                          {o.buyerName} → {o.sellerName} · {o.token === 'NGN' ? formatMoney(Number(o.amount), 'NGN') : `${o.amount} ${o.token}`} (${o.usd})
                        </span>
                        <span className="flex items-center gap-1.5 mt-1">
                          <OrderStatusChip status={o.status} />
                          {o.buyerConfirmation?.status === 'received' && <span className="text-[10px] font-black text-emerald-700">✓ buyer received</span>}
                          {o.needsDualApproval && <span className="text-[10px] font-black text-amber-700">2 admins</span>}
                        </span>
                      </span>
                      <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                    </button>
                    {expanded && (
                      <div className="px-3 pb-3 space-y-3 text-[11px]">
                        {o.summary && (
                          <div className="admin-pay-summary rounded-2xl overflow-hidden border border-[#e11d2e]/15">
                            <div className="px-3 py-2 bg-[#e11d2e] text-white flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#ffe4e6]">Payment summary</span>
                              <span className="text-[10px] font-bold text-white/70">{o.summary.method}</span>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-px bg-slate-200">
                              <div className="bg-white p-2.5">
                                <p className="text-[11px] font-semibold text-slate-400">Paid by</p>
                                <p className="font-black text-slate-900">{o.summary.paidBy.name}</p>
                                <p className="text-slate-500 break-all">{o.summary.paidBy.email || '—'}</p>
                              </div>
                              <div className="bg-white p-2.5">
                                <p className="text-[11px] font-semibold text-slate-400">Pay to (seller)</p>
                                <p className="font-black text-slate-900">{o.summary.payTo.name}</p>
                                <p className="text-slate-500 break-all">{o.summary.payTo.email || '—'}</p>
                                <p className="font-mono text-slate-800 break-all mt-0.5">{o.summary.payTo.destination || 'No payout account'}</p>
                              </div>
                              <div className="bg-white p-2.5 sm:col-span-2">
                                <p className="text-[11px] font-semibold text-slate-400">Product</p>
                                <p className="font-black text-slate-900">{o.summary.product.title}</p>
                                <p className="text-slate-500">Listed at {o.summary.product.price || '—'} · ID {o.summary.product.id}</p>
                              </div>
                            </div>
                            <dl className="bg-white p-2.5 grid grid-cols-[1fr_auto] gap-y-1 border-t border-slate-200">
                              <dt className="text-slate-500">Buyer paid</dt>
                              <dd className="font-black text-slate-900 text-right">{amt(o.summary.total)} <span className="text-slate-400 font-bold">(${o.summary.usd})</span></dd>
                              <dt className="text-slate-500">
                                Referral commission{o.summary.commission ? ` → ${o.summary.commission.to}${o.summary.commission.label ? ` (${o.summary.commission.label})` : ''}` : ''}
                                {o.summary.commission?.destination && <span className="block font-mono text-[10px] text-slate-600 break-all">{o.summary.commission.destination}</span>}
                                {o.summary.commission?.note && <span className="block text-[10px] text-slate-400">{o.summary.commission.note}</span>}
                              </dt>
                              <dd className="font-bold text-slate-800 text-right">{o.summary.commission ? `− ${amt(o.summary.commission.amount)}` : 'None'}</dd>
                              <dt className="text-slate-500">AgentsHQ fee ($1)</dt>
                              <dd className="font-bold text-slate-800 text-right">{o.summary.platformFee ? `− ${amt(o.summary.platformFee)}` : '—'}</dd>
                              <dt className="font-black text-slate-900 border-t border-slate-100 pt-1">Seller receives</dt>
                              <dd className="font-black text-[#e11d2e] text-right border-t border-slate-100 pt-1">{amt(o.summary.sellerReceives)}</dd>
                            </dl>
                          </div>
                        )}
                        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                          <dt className="text-slate-400 font-bold">Network</dt>
                          <dd className="font-bold text-slate-800">{CHAIN_LABEL[o.chain] || o.chain}</dd>
                          <dt className="text-slate-400 font-bold">Paid</dt>
                          <dd className="text-slate-800">
                            {o.paidAmount ? `${o.paidAmount} ${o.token}` : '—'} · {when(o.paidAt)}{' '}
                            {o.explorer && (
                              <a href={o.explorer} target="_blank" rel="noopener noreferrer" className="text-violet-700 font-bold inline-flex items-center gap-0.5">
                                tx <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </dd>
                          <dt className="text-slate-400 font-bold">{o.chain === 'ngn' ? 'Paystack ref' : 'Buyer wallet'}</dt>
                          <dd className="font-mono text-slate-700 break-all">{o.payer || '—'}</dd>
                          <dt className="text-slate-400 font-bold">Seller payout</dt>
                          <dd className="font-mono text-slate-700 break-all">
                            {o.sellerPayout?.to || '—'} {o.sellerPayout?.ownershipVerified ? '✓ verified' : '(email-confirmed)'}
                          </dd>
                          {o.referral && (
                            <>
                              <dt className="text-slate-400 font-bold">Referral</dt>
                              <dd className="text-slate-800">
                                {o.referral.name} ({o.referral.code}) · {o.referral.commissionLabel} = {o.referral.amount} {o.referral.token} ·{' '}
                                <span className="font-bold">{o.referral.status}</span>
                                {o.referral.to && <span className="block font-mono text-slate-600 break-all">{o.referral.to}</span>}
                                {o.referral.note && <span className="block text-slate-500">{o.referral.note}</span>}
                              </dd>
                            </>
                          )}
                          <dt className="text-slate-400 font-bold">Buyer says</dt>
                          <dd className="text-slate-800">{o.buyerConfirmation ? `${o.buyerConfirmation.status.replace('_', ' ')} · ${when(o.buyerConfirmation.at)}` : 'nothing yet'}</dd>
                          <dt className="text-slate-400 font-bold">Seller says</dt>
                          <dd className="text-slate-800">
                            {o.sellerConfirmation ? `${o.sellerConfirmation.status} · ${when(o.sellerConfirmation.at)}${o.sellerConfirmation.note ? ` · “${o.sellerConfirmation.note}”` : ''}` : 'nothing yet'}
                          </dd>
                          {!!o.approvals?.length && (
                            <>
                              <dt className="text-slate-400 font-bold">Approvals</dt>
                              <dd className="text-slate-800">{o.approvals.map((a) => `${a.action} by ${a.name}`).join(', ')}</dd>
                            </>
                          )}
                        </dl>

                        {cooldown && canMoney && (
                          <p className="flex items-start gap-1.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> The seller or referrer changed their payout address recently. Release unlocks {when(o.releaseAvailableAt)}.
                          </p>
                        )}

                        {o.dispute && (
                          <div className="rounded-xl border border-red-200 bg-red-50/60 p-2.5 space-y-1.5">
                            <p className="font-black text-red-800">
                              Dispute by {o.dispute.openedBy}: {o.dispute.reason}
                            </p>
                            {o.dispute.messages.map((m, i) => (
                              <p key={i} className={`p-2 rounded-lg ${m.from === 'admin' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}>
                                <span className="font-black">{m.from === 'admin' ? 'AgentsHQ' : `${m.name} (${m.from})`}</span> · {when(m.at)}
                                <br />
                                {m.text}
                              </p>
                            ))}
                            {canMoney && (
                              <div className="flex gap-1.5">
                                <input value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={1000} placeholder="Message both parties…" className="flex-1 min-w-0 glass-input rounded-lg px-2.5 py-2 text-xs" />
                                <button
                                  type="button"
                                  aria-label="Send"
                                  disabled={!msg.trim()}
                                  onClick={async () => {
                                    const r = await adminMessage(o.id, msg.trim());
                                    if (r.ok && r.order) {
                                      replace(r.order);
                                      setMsg('');
                                    } else setError(r.error || 'Could not send.');
                                  }}
                                  className="w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center cursor-pointer disabled:opacity-50"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {canMoney && (
                            <button type="button" onClick={() => startFlow(o, 'release')} className="admin-release inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer">
                              <Banknote className="w-3.5 h-3.5" /> Release to seller
                            </button>
                          )}
                          {canMoney && (
                            <button type="button" onClick={() => startFlow(o, 'refund')} className="admin-refund inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 font-black cursor-pointer">
                              <Undo2 className="w-3.5 h-3.5" /> Refund buyer
                            </button>
                          )}
                          {['awaiting_payment', 'expired'].includes(o.status) && (
                            <button type="button" onClick={() => startFlow(o, 'cancel')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-red-200 text-red-700 hover:bg-red-50 font-black cursor-pointer">
                              <Ban className="w-3.5 h-3.5" /> Cancel order
                            </button>
                          )}
                          {o.payout?.explorer && (
                            <a href={o.payout.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-violet-700 font-bold">
                              Payout tx <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Two-step confirmation: review → emailed code */}
      {flow && flowOrder && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div id="admin-approve-dialog" className="detail-sheet rise-in w-full max-w-sm rounded-[30px] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${flow.action === 'release' ? 'bg-emerald-600' : flow.action === 'refund' ? 'bg-slate-800' : 'bg-red-600'}`}>
                {flow.step === 'code' ? <KeyRound className="w-4 h-4 text-white" /> : <Lock className="w-4 h-4 text-white" />}
              </span>
              <p className="text-sm font-black text-slate-900 capitalize">{flow.action} · {flowOrder.listingTitle}</p>
            </div>
            <p className="text-[12px] p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800 break-words">{destination(flowOrder, flow.action)}</p>
            {flow.action === 'release' && flowOrder.buyerConfirmation?.status !== 'received' && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">The buyer has NOT confirmed receipt. A written reason is required.</p>
            )}
            {flowOrder.needsDualApproval && flow.action !== 'cancel' && <p className="text-[11px] text-slate-600">Large order: two different admins must approve before money moves.</p>}
            {flow.action === 'release' && flowOrder.manualRelease && (
              <input
                id="admin-transfer-ref"
                value={flow.transferRef}
                onChange={(e) => setFlow({ ...flow, transferRef: e.target.value })}
                maxLength={120}
                placeholder="Bank transfer reference(s), e.g. GTB-TRF-889911"
                className="w-full text-xs glass-input field rounded-2xl p-2.5 font-mono"
              />
            )}
            <textarea
              rows={2}
              value={flow.reason}
              onChange={(e) => setFlow({ ...flow, reason: e.target.value })}
              maxLength={500}
              placeholder={flow.action === 'release' ? 'Reason / notes (required if buyer has not confirmed)' : 'Reason (required)'}
              className="w-full text-xs glass-input field rounded-2xl p-2.5"
            />
            {flow.step === 'code' && (
              <>
                <p className="text-[11px] text-slate-600">Enter the 6-digit code sent to {flow.sentTo}.</p>
                <input
                  id="admin-code-input"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={flow.code}
                  onChange={(e) => setFlow({ ...flow, code: e.target.value.replace(/\D/g, '') })}
                  className="w-full text-center tracking-[0.4em] text-lg font-black glass-input field rounded-2xl px-3 py-2.5"
                  placeholder="••••••"
                />
              </>
            )}
            {error && <p className="text-[11px] font-semibold text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setFlow(null)} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">
                Back
              </button>
              {flow.step === 'confirm' ? (
                <button type="button" id="admin-send-code" onClick={sendCode} disabled={busy} className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black cursor-pointer disabled:opacity-60">
                  {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Email me a code
                </button>
              ) : (
                <button type="button" id="admin-approve" onClick={approve} disabled={busy || flow.code.length !== 6 || (flow.action === 'release' && !!flowOrder.manualRelease && flow.transferRef.trim().length < 4)} className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer disabled:opacity-60">
                  {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Approve {flow.action}
                </button>
              )}
            </div>
            <p className="text-[10px] text-slate-400 flex items-center gap-1">
              <ScrollText className="w-3 h-3" /> This action is recorded in the audit log.
            </p>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
