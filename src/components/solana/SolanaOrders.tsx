import React, { useEffect, useState } from 'react';
import { Loader2, ExternalLink, ChevronDown, Truck, PackageCheck, Link2, RefreshCw } from 'lucide-react';
import { SolOrder, listSolOrders, markSolOrderShipped, confirmSolOrderReceived, cancelSolOrder, onSolOrderUpdate } from '../../lib/solana';
import { OrderStatusChip, SolanaMark, HiveMark } from './SolanaMark';
import { listHiveOrders, markHiveOrderShipped, confirmHiveOrderReceived, cancelHiveOrder } from '../../lib/hive';
import { SolanaPayModal } from './SolanaPayModal';

const STEPS: { type: string; label: string }[] = [
  { type: 'created', label: 'Order placed' },
  { type: 'paid', label: 'Paid on-chain' },
  { type: 'shipped', label: 'Sent by seller' },
  { type: 'delivered', label: 'Received by buyer' },
];

const when = (ms: number) => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// Purchases and sales paid with Solana Pay, with delivery tracking anchored on-chain.
export const SolanaOrders: React.FC = () => {
  const [orders, setOrders] = useState<SolOrder[] | null>(null);
  const [tab, setTab] = useState<'all' | 'buyer' | 'seller'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [resume, setResume] = useState<{ id: string; chain: 'solana' | 'hive' } | null>(null);

  // Solana and Hive orders, newest first.
  const load = async () => {
    const [sol, hv] = await Promise.all([listSolOrders(), listHiveOrders()]);
    if (!sol.ok && !hv.ok) {
      setError(sol.error || hv.error || 'Could not load your orders.');
      return;
    }
    const all = [...(sol.orders || []).map((o) => ({ ...o, chain: 'solana' as const })), ...(hv.orders || []).map((o) => ({ ...o, chain: 'hive' as const }))];
    setOrders(all.sort((a, b) => b.createdAt - a.createdAt));
  };
  const isHive = (o: SolOrder) => o.chain === 'hive';
  useEffect(() => {
    load();
    return onSolOrderUpdate((o) => setOrders((prev) => (prev ? (prev.some((p) => p.id === o.id) ? prev.map((p) => (p.id === o.id ? { ...p, ...o } : p)) : [o, ...prev]) : prev)));
  }, []);

  const act = async (id: string, fn: () => Promise<{ ok: boolean; error?: string; order?: SolOrder }>) => {
    setBusy(id);
    setError('');
    const r = await fn();
    setBusy(null);
    if (r.ok && r.order) setOrders((prev) => prev && prev.map((p) => (p.id === id ? { ...r.order!, chain: p.chain } : p)));
    else setError(r.error || 'That did not work. Please try again.');
  };

  const shown = (orders || []).filter((o) => tab === 'all' || o.role === tab);

  return (
    <div id="solana-orders" className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100">
        <div className="flex items-center gap-2">
          <SolanaMark className="w-4 h-4" />
          <HiveMark className="w-4 h-4 -ml-1" />
          <p className="text-sm font-black text-slate-900">Crypto orders</p>
        </div>
        <button type="button" onClick={load} aria-label="Refresh" className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer">
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
        </button>
      </div>

      <div className="px-4 pt-3 flex gap-1.5">
        {(['all', 'buyer', 'seller'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1 rounded-full text-[11px] font-black cursor-pointer ${tab === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {t === 'all' ? 'All' : t === 'buyer' ? 'Purchases' : 'Sales'}
          </button>
        ))}
      </div>

      <div className="p-4 space-y-2.5">
        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        {!orders && <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />}
        {orders && !shown.length && <p className="text-xs text-slate-500 text-center py-4">No crypto orders yet.</p>}

        {shown.map((o) => {
          const expanded = open === o.id;
          const done = new Set<string>(o.events.map((e) => e.type));
          return (
            <div key={o.id} className="sol-order rounded-2xl border border-slate-200 overflow-hidden">
              <button type="button" onClick={() => setOpen(expanded ? null : o.id)} className="w-full flex items-center gap-3 p-3 text-left cursor-pointer hover:bg-slate-50">
                {o.listingImage ? (
                  <img src={o.listingImage} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" loading="lazy" decoding="async" />
                ) : (
                  <span className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-black text-slate-900 truncate">{o.listingTitle}</span>
                  <span className="block text-[11px] text-slate-500 truncate">
                    {o.role === 'buyer' ? `From ${o.sellerName}` : `To ${o.buyerName}`} · {o.amount} {o.token}
                  </span>
                  <span className="flex items-center gap-1.5 mt-1">
                    <OrderStatusChip status={o.status} />
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                      {isHive(o) ? <HiveMark className="w-3 h-3" /> : <SolanaMark className="w-3 h-3" />}
                      {isHive(o) ? 'Hive' : 'Solana'}
                    </span>
                  </span>
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${expanded ? 'rotate-180' : ''}`} />
              </button>

              {expanded && (
                <div className="px-3 pb-3 space-y-3">
                  {/* Timeline */}
                  <ol className="relative ml-2 border-l-2 border-slate-100 space-y-2.5 pt-1">
                    {STEPS.map((s) => {
                      const ev = o.events.find((e) => e.type === s.type);
                      return (
                        <li key={s.type} className="pl-4 relative">
                          <span className={`absolute -left-[7px] top-0.5 w-3 h-3 rounded-full border-2 ${done.has(s.type) ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-slate-300'}`} />
                          <p className={`text-[11px] font-black ${done.has(s.type) ? 'text-slate-900' : 'text-slate-400'}`}>{s.label}</p>
                          {ev && (
                            <p className="text-[10px] text-slate-500 flex flex-wrap items-center gap-x-2">
                              {when(ev.at)}
                              {ev.note && <span className="text-slate-700">“{ev.note}”</span>}
                              {ev.explorer && (
                                <a href={ev.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-violet-700 hover:underline">
                                  Payment <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                              {ev.anchorExplorer && (
                                <a href={ev.anchorExplorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-emerald-700 hover:underline" title="Recorded on the AgentsHQ Solana registry">
                                  <Link2 className="w-2.5 h-2.5" /> On-chain record
                                </a>
                              )}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ol>

                  {/* Actions */}
                  {o.role === 'seller' && o.status === 'paid' && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={140}
                        placeholder="Optional: courier / tracking number / pickup note"
                        className="w-full text-xs glass-input rounded-xl px-3 py-2 text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => act(o.id, () => (isHive(o) ? markHiveOrderShipped(o.id, note) : markSolOrderShipped(o.id, note))).then(() => setNote(''))}
                        disabled={busy === o.id}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                      >
                        {busy === o.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5" />} Mark as sent / handed over
                      </button>
                    </div>
                  )}
                  {o.role === 'buyer' && (o.status === 'paid' || o.status === 'shipped') && (
                    <button
                      type="button"
                      onClick={() => act(o.id, () => (isHive(o) ? confirmHiveOrderReceived(o.id) : confirmSolOrderReceived(o.id)))}
                      disabled={busy === o.id}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                    >
                      {busy === o.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PackageCheck className="w-3.5 h-3.5" />} I received it
                    </button>
                  )}
                  {o.role === 'buyer' && (o.status === 'pending' || o.status === 'confirming') && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setResume({ id: o.id, chain: isHive(o) ? 'hive' : 'solana' })} className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black cursor-pointer">
                        {o.status === 'confirming' ? 'View payment' : 'Continue payment'}
                      </button>
                      {o.status === 'pending' && (
                        <button type="button" onClick={() => act(o.id, () => (isHive(o) ? cancelHiveOrder(o.id) : cancelSolOrder(o.id)))} className="px-3 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">
                          Cancel
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {resume && (
        <SolanaPayModal
          chain={resume.chain}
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
