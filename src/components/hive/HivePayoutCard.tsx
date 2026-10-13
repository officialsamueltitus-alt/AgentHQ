import React, { useEffect, useState } from 'react';
import { Loader2, ExternalLink, BadgeCheck, Mail, ShieldCheck, AlertCircle, PenLine } from 'lucide-react';
import { HivePayout, getMyHive, startHivePayout, confirmHivePayout, removeHivePayout, getHiveChallenge, submitHiveSignature, getKeychain, keychainSign, looksLikeHiveName, normaliseHiveName } from '../../lib/hive';
import { HiveMark } from './HiveMark';
import { HiveGuideModal } from './HiveGuideModal';

const GUIDE_SEEN_KEY = 'agentshq_hive_guide_seen';

type Step = 'loading' | 'view' | 'edit' | 'code';

// Where sellers set the Hive account that receives HBD / HIVE payments.
export const HivePayoutCard: React.FC = () => {
  const [step, setStep] = useState<Step>('loading');
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideSeen, setGuideSeen] = useState(() => {
    try {
      return localStorage.getItem(GUIDE_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  const openGuide = () => {
    setGuideOpen(true);
    setGuideSeen(true);
    try {
      localStorage.setItem(GUIDE_SEEN_KEY, '1');
    } catch {
      // private mode: the dot just keeps pulsing
    }
  };
  const [payout, setPayout] = useState<HivePayout | null>(null);
  const [account, setAccount] = useState('');
  const [pendingAccount, setPendingAccount] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const hasKeychain = typeof window !== 'undefined' && Boolean(getKeychain());

  useEffect(() => {
    (async () => {
      const r = await getMyHive();
      if (r.ok) {
        setPayout(r.payout || null);
        if (r.pending) {
          setPendingAccount(r.pending.account);
          setStep('code');
        } else setStep('view');
      } else {
        setError(r.error || 'Could not load your Hive settings.');
        setStep('view');
      }
    })();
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

  const submitAccount = () =>
    run('save', async () => {
      const name = normaliseHiveName(account);
      if (!looksLikeHiveName(name)) throw new Error("That doesn't look like a Hive username (e.g. sade.shop).");
      const r = await startHivePayout(name);
      if (!r.ok) throw new Error(r.error || 'Could not save that account.');
      setPendingAccount(name);
      setCode('');
      setStep('code');
    });

  const submitCode = () =>
    run('confirm', async () => {
      const r = await confirmHivePayout(code.trim());
      if (!r.ok || !r.payout) throw new Error(r.error || 'Could not confirm.');
      setPayout(r.payout);
      setAccount('');
      setStep('view');
      setNotice('Done! Buyers can now pay you in HBD or HIVE.');
    });

  const verify = () =>
    run('verify', async () => {
      const ch = await getHiveChallenge();
      if (!ch.ok || !ch.message || !ch.account) throw new Error(ch.error || 'Could not start verification.');
      const signature = await keychainSign(ch.account, ch.message);
      const r = await submitHiveSignature(signature);
      if (!r.ok || !r.payout) throw new Error(r.error || 'Verification failed.');
      setPayout(r.payout);
      setNotice('Account verified. Buyers will see a "Verified account" badge.');
    });

  const turnOff = () =>
    run('remove', async () => {
      if (!window.confirm('Turn off Hive payments? Buyers will no longer be able to pay you with Hive.')) return;
      const r = await removeHivePayout();
      if (!r.ok) throw new Error(r.error || 'Could not turn it off.');
      setPayout(null);
      setStep('view');
    });

  return (
    <div id="hive-payout-card" className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3.5 bg-[radial-gradient(130%_160%_at_0%_0%,#5c0a1d_0%,#0f172a_60%,#1e1b4b_100%)] text-white flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
          <HiveMark className="w-4 h-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black leading-tight">Hive payments</p>
          <p className="text-[10px] text-white/70">Get paid in HBD or HIVE through AgentsHQ escrow</p>
        </div>
        {/* Notice dot: opens the guide to getting and adding a Hive account */}
        <button
          id="btn-hive-guide"
          type="button"
          onClick={openGuide}
          aria-label="How to get and add your Hive wallet"
          title="How to get and add your Hive wallet"
          className="relative shrink-0 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer"
        >
          {!guideSeen && <span className="absolute inline-flex w-5 h-5 rounded-full bg-amber-300 opacity-60 animate-ping" />}
          <span className="relative w-3 h-3 rounded-full bg-amber-300 ring-2 ring-amber-100/40" />
        </button>
      </div>
      {guideOpen && <HiveGuideModal onClose={() => setGuideOpen(false)} />}

      <div className="p-4 space-y-3">
        {error && (
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">{notice}</div>}
        {step === 'loading' && <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />}

        {step === 'view' && payout && (
          <>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Payout account</p>
              <p id="hive-payout-account" className="text-base font-black text-slate-900">@{payout.account}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {payout.ownershipVerified ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    <BadgeCheck className="w-3 h-3" /> Verified account
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                    <Mail className="w-3 h-3" /> Email-confirmed
                  </span>
                )}
                <a href={payout.explorer} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 hover:underline">
                  HiveHub <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
            {!payout.ownershipVerified && (
              <div className="p-3 rounded-2xl border border-rose-200 bg-rose-50/60">
                <p className="text-xs font-black text-slate-900">Prove it's your account (recommended)</p>
                <p className="text-[11px] text-slate-600 mt-0.5">Sign a free message with your posting key in Hive Keychain. Nothing is sent or spent.</p>
                {hasKeychain ? (
                  <button
                    type="button"
                    onClick={verify}
                    disabled={!!busy}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E31337] hover:bg-[#c50f2f] text-white text-[11px] font-black cursor-pointer disabled:opacity-60"
                  >
                    {busy === 'verify' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PenLine className="w-3.5 h-3.5" />} Verify with Hive Keychain
                  </button>
                ) : (
                  <p className="text-[10px] text-slate-500 mt-2">Install Hive Keychain (or open AgentsHQ in the Keychain app's browser) to verify.</p>
                )}
              </div>
            )}
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => { setStep('edit'); setAccount(''); }} className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer">
                Change account
              </button>
              <button type="button" onClick={turnOff} disabled={!!busy} className="px-3 py-2.5 rounded-xl text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer">
                Turn off
              </button>
            </div>
          </>
        )}

        {(step === 'edit' || (step === 'view' && !payout)) && (
          <>
            {!payout && (
              <ul className="space-y-1 text-[11px] text-slate-600">
                <li className="flex gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />Buyers pay into AgentsHQ escrow. Once the order is confirmed and an admin approves it, the payment is sent to this account.</li>
                <li className="flex gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />Payments count only once they're irreversible on Hive.</li>
                <li className="flex gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />Referral commissions you earn are paid here too. AgentsHQ charges a $1 fee per sale, taken from the sale.</li>
                <li>
                  <button type="button" onClick={openGuide} className="text-[11px] font-black text-[#E31337] hover:underline cursor-pointer">
                    New to Hive? See how to get a Hive wallet →
                  </button>
                </li>
              </ul>
            )}
            <label htmlFor="input-hive-account" className="block text-[11px] font-black text-slate-700">
              Your Hive username
            </label>
            <div className="flex items-center glass-input rounded-xl px-3">
              <span className="text-sm font-black text-slate-400">@</span>
              <input
                id="input-hive-account"
                type="text"
                value={account}
                onChange={(e) => setAccount(e.target.value.replace(/^@/, '').toLowerCase())}
                placeholder="yourname"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                className="flex-1 min-w-0 bg-transparent py-2.5 pl-1 text-sm font-bold text-slate-900 outline-none"
              />
            </div>
            <p className="text-[10px] text-slate-500">We'll check the account exists and email you a code to confirm it. We never ask for your keys.</p>
            <div className="flex gap-2">
              {payout && (
                <button type="button" onClick={() => setStep('view')} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">
                  Cancel
                </button>
              )}
              <button
                id="btn-save-hive-account"
                type="button"
                onClick={submitAccount}
                disabled={!!busy || !account}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {busy === 'save' && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Continue
              </button>
            </div>
          </>
        )}

        {step === 'code' && (
          <>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Check your email
              </p>
              <p className="text-[11px] text-slate-600 mt-1">
                We sent a 6-digit code to confirm payments should go to <strong>@{pendingAccount}</strong>.
              </p>
            </div>
            <input
              id="input-hive-code"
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
              <button type="button" onClick={() => { setStep(payout ? 'view' : 'edit'); setAccount(pendingAccount); }} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">
                Back
              </button>
              <button
                id="btn-confirm-hive-code"
                type="button"
                onClick={submitCode}
                disabled={!!busy || code.length !== 6}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {busy === 'confirm' && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Confirm account
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
