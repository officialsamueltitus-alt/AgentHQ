import React, { useState } from 'react';
import { BadgeCheck, Copy, Check, ExternalLink, QrCode, Wallet } from 'lucide-react';
import { BACKEND_URL } from '../../lib/api';
import { copyText } from '../../lib/clipboard';
import { HiveMark } from './HiveMark';

export interface HiveRecord {
  account: string;
  explorer: string;
  ownershipVerified?: boolean;
}

// A user's public track record on Hive: their confirmed Hive account. Every AgentsHQ escrow sale
// paid to them and every referral commission they receive arrives there from the AgentsHQ
// escrow account with an "AgentsHQ …" memo, so anyone can check it on a Hive explorer.
export const HiveRecordCard: React.FC<{ uid: string; record?: HiveRecord | null; name?: string; own?: boolean }> = ({ uid, record, name, own }) => {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  if (!record) {
    if (!own) return null;
    return (
      <section id="hive-record-card" className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 to-[#3b0a17] text-white shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <HiveMark className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-wider text-white/60">Your Hive record</p>
            <p className="text-sm font-bold">Add your Hive account to get a public, verifiable record of your sales.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('agentshq-open-wallet'))}
          className="mt-3 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white text-slate-950 text-xs font-black cursor-pointer"
        >
          <Wallet className="w-3.5 h-3.5" /> Add Hive account
        </button>
      </section>
    );
  }

  return (
    <section id="hive-record-card" className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 to-[#3b0a17] text-white shadow-lg">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
          <HiveMark className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-white/60">AgentsHQ record · Hive</p>
          <p className="font-mono text-sm font-bold truncate">@{record.account}</p>
        </div>
        {record.ownershipVerified && <BadgeCheck className="w-5 h-5 text-emerald-400 shrink-0" aria-label="Account ownership verified" />}
      </div>
      <p className="text-[11px] text-white/70 mt-2.5 leading-relaxed">
        {own ? 'Your' : `${name || 'This user'}'s`} Hive account. Every sale paid through AgentsHQ escrow and every referral commission arrives here from the AgentsHQ escrow
        account with an "AgentsHQ" memo, recorded publicly on the Hive blockchain.
      </p>
      <div className="flex flex-wrap gap-2 mt-3">
        <a
          id="btn-view-hive-record"
          href={record.explorer}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white text-slate-950 text-xs font-black"
        >
          View on HiveHub <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <button
          type="button"
          onClick={async () => {
            if (await copyText(`@${record.account}`)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }
          }}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {copied ? 'Copied' : 'Copy'}
        </button>
        {BACKEND_URL && (
          <button type="button" onClick={() => setShowQr(!showQr)} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer">
            <QrCode className="w-3.5 h-3.5" /> {showQr ? 'Hide QR' : 'QR code'}
          </button>
        )}
      </div>
      {showQr && BACKEND_URL && (
        <div className="mt-3 flex justify-center">
          <img src={`${BACKEND_URL}/api/users/${encodeURIComponent(uid)}/record-qr.svg`} alt="QR code for this Hive account" className="w-40 h-40 rounded-xl bg-white p-2" />
        </div>
      )}
    </section>
  );
};
