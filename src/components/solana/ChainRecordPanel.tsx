import React, { useState } from 'react';
import { ShieldCheck, Loader2, ExternalLink, CheckCircle2, XCircle, Fingerprint } from 'lucide-react';
import { ListingPost } from '../../types';
import { ChainRecord, getChainRecord } from '../../lib/solana';
import { getHiveChainRecord } from '../../lib/hive';
import { SolanaMark, HiveMark } from './SolanaMark';

const Row: React.FC<{ ok: boolean | null | undefined; label: string }> = ({ ok, label }) => (
  <li className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
    {ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />}
    {label}
  </li>
);

// The listing's fingerprint is recorded on Solana and/or Hive by the AgentsHQ registry.
// Anyone can re-check it here, or independently on Solscan / HiveHub.
export const ChainRecordPanel: React.FC<{ post: ListingPost }> = ({ post }) => {
  const [records, setRecords] = useState<{ solana?: ChainRecord; hive?: ChainRecord } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!post.chain && !post.hiveChain && !post.chainSalesCount) return null;
  const networks = [post.chain && 'Solana', post.hiveChain && 'Hive'].filter(Boolean).join(' & ') || 'the blockchain';
  const recordedAt = post.chain?.at || post.hiveChain?.at;

  const verify = async () => {
    setBusy(true);
    setError('');
    const [sol, hv] = await Promise.all([post.chain ? getChainRecord(post.id, true) : null, post.hiveChain ? getHiveChainRecord(post.id, true) : null]);
    setBusy(false);
    if ((sol && !sol.ok) || (hv && !hv.ok)) setError((sol && sol.error) || (hv && hv.error) || 'Could not reach the registry right now.');
    setRecords({ solana: sol && sol.ok ? (sol as ChainRecord) : undefined, hive: hv && hv.ok ? (hv as ChainRecord) : undefined });
  };

  const block = (name: 'Solana' | 'Hive', r: ChainRecord) => (
    <div key={name} className="p-2.5 rounded-xl bg-white/70 border border-slate-200 space-y-1.5">
      <p className="text-[11px] font-black text-slate-900 flex items-center gap-1.5">
        {name === 'Solana' ? <SolanaMark className="w-3.5 h-3.5" /> : <HiveMark className="w-3.5 h-3.5" />} {name}
      </p>
      <ul className="space-y-1">
        {r.registered && <Row ok={r.matchesRecord} label={r.matchesRecord ? 'Listing details match the on-chain fingerprint' : 'Listing changed since it was recorded'} />}
        {r.onChain && <Row ok={r.onChain.memoMatches} label={`Fingerprint found on ${name}`} />}
        {r.onChain && <Row ok={r.onChain.signedByRegistry} label="Signed by the official AgentsHQ registry" />}
      </ul>
      <div className="flex flex-wrap gap-3">
        {r.explorer && (
          <a href={r.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-black text-violet-700 hover:underline">
            Listing record <ExternalLink className="w-3 h-3" />
          </a>
        )}
        {r.sales.slice(0, 3).map((s, i) =>
          s.anchors[0] ? (
            <a key={i} href={s.anchors[0].explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline">
              Sale {i + 1} ({s.status}) <ExternalLink className="w-3 h-3" />
            </a>
          ) : null
        )}
      </div>
    </div>
  );

  const hash = records?.solana?.hash || records?.hive?.hash;

  return (
    <div id="chain-record-panel" className="p-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-violet-50">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center shrink-0 gap-0.5">
            {post.chain && <SolanaMark className={post.hiveChain ? 'w-3 h-3' : 'w-4 h-4'} />}
            {post.hiveChain && <HiveMark className={post.chain ? 'w-3 h-3' : 'w-4 h-4'} />}
            {!post.chain && !post.hiveChain && <ShieldCheck className="w-4 h-4 text-emerald-400" />}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-black text-slate-900 flex items-center gap-1">
              Registered on {networks} <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            </p>
            <p className="text-[11px] text-slate-600">
              {recordedAt ? `Recorded ${new Date(recordedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}` : 'Sales recorded on-chain'}
              {post.chainSalesCount ? ` · ${post.chainSalesCount} sale${post.chainSalesCount === 1 ? '' : 's'} on-chain` : ''}
            </p>
          </div>
        </div>
        {(post.chain || post.hiveChain) && (
          <button
            id="btn-verify-chain"
            type="button"
            onClick={verify}
            disabled={busy}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Fingerprint className="w-3.5 h-3.5" />} Verify
          </button>
        )}
      </div>

      {error && <p className="mt-2 text-[11px] font-semibold text-red-600">{error}</p>}

      {records && (
        <div className="mt-3 space-y-2">
          {records.solana && block('Solana', records.solana)}
          {records.hive && block('Hive', records.hive)}
          {hash && <p className="text-[10px] font-mono text-slate-500 break-all">sha256: {hash}</p>}
        </div>
      )}
    </div>
  );
};
