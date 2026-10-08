import React, { useState } from 'react';
import { BadgeCheck, Copy, Check, ExternalLink, QrCode } from 'lucide-react';
import { BACKEND_URL } from '../../lib/api';
import { copyText } from '../../lib/clipboard';
import { SolanaMark } from './SolanaMark';

// A user's public AgentsHQ ID on Solana. Every escrow sale they make, and every referral
// commission paid from (or to) them, is co-signed by this ID, so its Solscan page is a public,
// tamper-proof record anyone can check before trusting them.
export const ChainIdCard: React.FC<{ uid: string; solanaId?: { address: string; explorer: string } | null; name?: string; own?: boolean }> = ({ uid, solanaId, name, own }) => {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  if (!solanaId) return null;
  const short = `${solanaId.address.slice(0, 6)}…${solanaId.address.slice(-6)}`;
  return (
    <section id="chain-id-card" className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-800 text-white shadow-lg">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
          <SolanaMark className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-white/60">AgentsHQ ID · Solana</p>
          <p className="font-mono text-sm font-bold truncate" title={solanaId.address}>{short}</p>
        </div>
        <BadgeCheck className="w-5 h-5 text-emerald-400 shrink-0" />
      </div>
      <p className="text-[11px] text-white/70 mt-2.5 leading-relaxed">
        {own ? 'Your' : `${name || 'This user'}'s`} unique ID. Look it up on Solscan to see every sale made through AgentsHQ escrow and every referral commission paid, recorded on the Solana blockchain.
      </p>
      <div className="flex flex-wrap gap-2 mt-3">
        <a
          id="btn-view-id-solscan"
          href={solanaId.explorer}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white text-slate-950 text-xs font-black"
        >
          View on Solscan <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <button
          type="button"
          onClick={async () => {
            if (await copyText(solanaId.address)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }
          }}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {copied ? 'Copied' : 'Copy ID'}
        </button>
        {BACKEND_URL && (
          <button type="button" onClick={() => setShowQr(!showQr)} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer">
            <QrCode className="w-3.5 h-3.5" /> {showQr ? 'Hide QR' : 'QR code'}
          </button>
        )}
      </div>
      {showQr && BACKEND_URL && (
        <div className="mt-3 flex justify-center">
          <img src={`${BACKEND_URL}/api/users/${encodeURIComponent(uid)}/id-qr.svg`} alt="QR code for this ID on Solscan" className="w-40 h-40 rounded-xl bg-white p-2" />
        </div>
      )}
    </section>
  );
};
