import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Copy, Check, ExternalLink, BadgeCheck, Mail, ShieldCheck, AlertCircle, PenLine, Wallet } from 'lucide-react';
import { copyText } from '../../lib/clipboard';
import {
  SolPayout,
  getMySolana,
  startPayoutChange,
  confirmPayoutChange,
  removePayout,
  getOwnershipChallenge,
  submitOwnershipSignature,
  detectWallets,
  connectWallet,
  signWithWallet,
  looksLikeSolanaAddress,
  shortAddress,
  DetectedWallet,
} from '../../lib/solana';
import { SolanaMark } from './SolanaMark';

type Step = 'loading' | 'view' | 'edit' | 'code';

// Where sellers set the Solana wallet that receives Solana Pay payments.
export const SolanaPayoutCard: React.FC = () => {
  const [step, setStep] = useState<Step>('loading');
  const [payout, setPayout] = useState<SolPayout | null>(null);
  const [cluster, setCluster] = useState('mainnet-beta');
  const [address, setAddress] = useState('');
  const [pendingAddress, setPendingAddress] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const wallets = useMemo<DetectedWallet[]>(() => (typeof window === 'undefined' ? [] : detectWallets()), []);

  const load = async () => {
    const r = await getMySolana();
    if (r.ok) {
      setPayout(r.payout || null);
      setCluster(r.cluster || 'mainnet-beta');
      if (r.pending) {
        setPendingAddress(r.pending.address);
        setStep('code');
      } else setStep('view');
    } else {
      setError(r.error || 'Could not load your Solana settings.');
      setStep('view');
    }
  };
  useEffect(() => {
    load();
  }, []);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(null);
    }
  };

  const fillFromWallet = (w: DetectedWallet) =>
    run(`connect-${w.name}`, async () => {
      setAddress(await connectWallet(w));
    });

  const submitAddress = () =>
    run('save', async () => {
      const a = address.trim();
      if (!looksLikeSolanaAddress(a)) throw new Error("That doesn't look like a Solana wallet address. Copy it from your wallet app.");
      const r = await startPayoutChange(a);
      if (!r.ok) throw new Error(r.error || 'Could not save that address.');
      setPendingAddress(a);
      setCode('');
      setStep('code');
    });

  const submitCode = () =>
    run('confirm', async () => {
      const r = await confirmPayoutChange(code.trim());
      if (!r.ok || !r.payout) throw new Error(r.error || 'Could not confirm.');
      setPayout(r.payout);
      setAddress('');
      setStep('view');
      setNotice('Done! Buyers can now pay you with Solana Pay.');
    });

  const verifyOwnership = (w: DetectedWallet) =>
    run(`verify-${w.name}`, async () => {
      const connected = await connectWallet(w);
      if (payout && connected !== payout.address) {
        throw new Error(`${w.name} is connected to ${shortAddress(connected)}, not your payout wallet ${shortAddress(payout.address)}. Switch accounts in ${w.name} and try again.`);
      }
      const ch = await getOwnershipChallenge();
      if (!ch.ok || !ch.message) throw new Error(ch.error || 'Could not start verification.');
      const signature = await signWithWallet(w, ch.message);
      const r = await submitOwnershipSignature(signature);
      if (!r.ok || !r.payout) throw new Error(r.error || 'Verification failed.');
      setPayout(r.payout);
      setNotice('Wallet verified. Buyers will see a "Wallet verified" badge.');
    });

  const turnOff = () =>
    run('remove', async () => {
      if (!window.confirm('Turn off Solana payments? Buyers will no longer be able to pay you with Solana Pay.')) return;
      const r = await removePayout();
      if (!r.ok) throw new Error(r.error || 'Could not turn it off.');
      setPayout(null);
      setStep('view');
    });

  return (
    <div id="solana-payout-card" className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3.5 bg-[radial-gradient(130%_160%_at_0%_0%,#2b1055_0%,#0f172a_60%,#052e2b_100%)] text-white flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
          <SolanaMark className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-black leading-tight">Solana Pay</p>
          <p className="text-[10px] text-white/70">Get paid in USDC or SOL through AgentsHQ escrow</p>
        </div>
        {cluster === 'devnet' && <span className="ml-auto text-[9px] font-black uppercase bg-amber-400 text-amber-950 px-1.5 py-0.5 rounded">Devnet</span>}
      </div>

      <div className="p-4 space-y-3">
        {error && (
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">{notice}</div>}

        {step === 'loading' && <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />}

        {/* Current wallet */}
        {step === 'view' && payout && (
          <>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Payout wallet</p>
              <p id="solana-payout-address" className="text-xs font-mono font-bold text-slate-900 break-all">{payout.address}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {payout.ownershipVerified ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    <BadgeCheck className="w-3 h-3" /> Wallet verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                    <Mail className="w-3 h-3" /> Email-confirmed
                  </span>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    if (await copyText(payout.address)) {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />} Copy
                </button>
                <a href={payout.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-700 hover:underline">
                  Solscan <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {!payout.ownershipVerified && (
              <div className="p-3 rounded-2xl border border-violet-200 bg-violet-50/60">
                <p className="text-xs font-black text-slate-900">Prove it's your wallet (recommended)</p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Sign a free message in your wallet. Nothing is sent or spent. Buyers then see a "Wallet verified" badge.
                </p>
                {wallets.length ? (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {wallets.map((w) => (
                      <button
                        key={w.name}
                        type="button"
                        onClick={() => verifyOwnership(w)}
                        disabled={!!busy}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-black cursor-pointer disabled:opacity-60"
                      >
                        {busy === `verify-${w.name}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PenLine className="w-3.5 h-3.5" />} Verify with {w.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-500 mt-2">Open AgentsHQ in your wallet app's browser (Phantom, Solflare or Backpack) to verify.</p>
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button type="button" onClick={() => { setStep('edit'); setAddress(''); }} className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer">
                Change wallet
              </button>
              <button type="button" onClick={turnOff} disabled={!!busy} className="px-3 py-2.5 rounded-xl text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer">
                Turn off
              </button>
            </div>
          </>
        )}

        {/* Add / change */}
        {(step === 'edit' || (step === 'view' && !payout)) && (
          <>
            {!payout && (
              <ul className="space-y-1 text-[11px] text-slate-600">
                <li className="flex gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />Buyers pay into AgentsHQ escrow. Once the order is confirmed and an admin approves it, the payment is sent to this wallet.</li>
                <li className="flex gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />Every payment is checked on-chain before you're told it's paid.</li>
              </ul>
            )}
            <label htmlFor="input-solana-address" className="block text-[11px] font-black text-slate-700">
              Your Solana wallet address
            </label>
            <input
              id="input-solana-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value.trim())}
              placeholder="e.g. 7xKX…your wallet address"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className="w-full text-xs font-mono glass-input rounded-xl px-3 py-2.5 text-slate-900"
            />
            {wallets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {wallets.map((w) => (
                  <button
                    key={w.name}
                    type="button"
                    onClick={() => fillFromWallet(w)}
                    disabled={!!busy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-black text-slate-800 cursor-pointer"
                  >
                    {busy === `connect-${w.name}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wallet className="w-3.5 h-3.5" />} Use my {w.name} address
                  </button>
                ))}
              </div>
            )}
            <p className="text-[10px] text-slate-500">
              Paste your main wallet address (not a token account or an exchange deposit address). We'll email you a code to confirm it.
            </p>
            <div className="flex gap-2">
              {payout && (
                <button type="button" onClick={() => setStep('view')} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">
                  Cancel
                </button>
              )}
              <button
                id="btn-save-solana-address"
                type="button"
                onClick={submitAddress}
                disabled={!!busy || !address}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {busy === 'save' && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Continue
              </button>
            </div>
          </>
        )}

        {/* Email code */}
        {step === 'code' && (
          <>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Check your email
              </p>
              <p className="text-[11px] text-slate-600 mt-1">We sent a 6-digit code to confirm payments should go to:</p>
              <p className="text-[11px] font-mono font-bold text-slate-900 break-all mt-1">{pendingAddress}</p>
              <p className="text-[10px] text-slate-500 mt-1">Check it matches your wallet exactly before confirming.</p>
            </div>
            <input
              id="input-solana-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="6-digit code"
              className="w-full text-center tracking-[0.4em] text-lg font-black glass-input rounded-xl px-3 py-2.5 text-slate-900"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => { setStep(payout ? 'view' : 'edit'); setAddress(pendingAddress); }} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">
                Back
              </button>
              <button
                id="btn-confirm-solana-code"
                type="button"
                onClick={submitCode}
                disabled={!!busy || code.length !== 6}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {busy === 'confirm' && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Confirm wallet
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
