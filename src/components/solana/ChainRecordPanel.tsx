import React, { useState } from 'react';
import { ShieldCheck, Loader2, ExternalLink, CheckCircle2, XCircle, Fingerprint } from 'lucide-react';
import { ListingPost } from '../../types';
import { ChainRecord, getChainRecord } from '../../lib/solana';
import { SolanaMark } from './SolanaMark';

// "Registered on Solana": the listing's fingerprint is anchored on-chain by the AgentsHQ
// registry wallet. Anyone can re-check it here or on Solscan.
export const ChainRecordPanel: React.FC<{ post: ListingPost }> = ({ post }) => {
  const [record, setRecord] = useState<ChainRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!post.chain && !post.chainSalesCount) return null;

  const verify = async () => {
    setBusy(true);
    setError('');
    const r = await getChainRecord(post.id, true);
    setBusy(false);
    if (r.ok) setRecord(r as ChainRecord);
    else setError(r.error || 'Could not reach the registry right now.');
  };

  const Row: React.FC<{ ok: boolean | null | undefined; label: string }> = ({ ok, label }) => (
    <li className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
      {ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-red-500" />}
      {label}
    </li>
  );

  return (
    <div id="chain-record-panel" className="p-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-violet-50">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center shrink-0">
            <SolanaMark className="w-4 h-4" />
          </span>
          <div>
            <p className="text-sm font-black text-slate-900 flex items-center gap-1">
              Registered on Solana <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </p>
            <p className="text-[11px] text-slate-600">
              {post.chain ? `Recorded ${new Date(post.chain.at).toLocaleDateString(undefined, { dateStyle: 'medium' })}` : 'Sales recorded on-chain'}
              {post.chainSalesCount ? ` · ${post.chainSalesCount} sale${post.chainSalesCount === 1 ? '' : 's'} on-chain` : ''}
            </p>
          </div>
        </div>
        <button
          id="btn-verify-chain"
          type="button"
          onClick={verify}
          disabled={busy}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black cursor-pointer disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Fingerprint className="w-3.5 h-3.5" />} Verify
        </button>
      </div>

      {error && <p className="mt-2 text-[11px] font-semibold text-red-600">{error}</p>}

      {record && (
        <div className="mt-3 space-y-2">
          <ul className="space-y-1">
            {record.registered && <Row ok={record.matchesRecord} label={record.matchesRecord ? 'Listing details match the on-chain fingerprint' : 'Listing changed since it was recorded'} />}
            {record.onChain && <Row ok={record.onChain.memoMatches} label="Fingerprint found in the Solana transaction" />}
            {record.onChain && <Row ok={record.onChain.signedByRegistry} label="Signed by the official AgentsHQ registry wallet" />}
          </ul>
          <p className="text-[10px] font-mono text-slate-500 break-all">sha256: {record.hash}</p>
          <div className="flex flex-wrap gap-3">
            {record.explorer && (
              <a href={record.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-black text-violet-700 hover:underline">
                Listing record on Solscan <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {record.sales.slice(0, 3).map((s, i) =>
              s.anchors[0] ? (
                <a key={i} href={s.anchors[0].explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline">
                  Sale {i + 1} ({s.status}) <ExternalLink className="w-3 h-3" />
                </a>
              ) : null
            )}
          </div>
        </div>
      )}
    </div>
  );
};
