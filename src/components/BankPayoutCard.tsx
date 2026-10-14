import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Mail, ShieldCheck, AlertCircle, Landmark, Lock, Search } from 'lucide-react';
import { BankPayout, getMyNgn, getNgnBanks, startNgnPayout, confirmNgnPayout, removeNgnPayout } from '../lib/escrow';

type Step = 'loading' | 'view' | 'edit' | 'code';

const mask = (n: string) => `•••• ${n.slice(-4)}`;

// Where sellers (and referrers) set the Nigerian bank account that receives naira payouts.
// Private: only the owner and AgentsHQ admins ever see it. Buyers pay AgentsHQ escrow.
export const BankPayoutCard: React.FC = () => {
  const [step, setStep] = useState<Step>('loading');
  const [available, setAvailable] = useState(true);
  const [payout, setPayout] = useState<BankPayout | null>(null);
  const [pending, setPending] = useState<BankPayout | null>(null);
  const [banks, setBanks] = useState<{ name: string; code: string }[] | null>(null);
  const [bankQuery, setBankQuery] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    (async () => {
      const r = await getMyNgn();
      if (r.ok) {
        setAvailable(r.available !== false);
        setPayout(r.payout || null);
        if (r.pending) {
          setPending(r.pending);
          setStep('code');
        } else setStep('view');
      } else {
        setError(r.error || 'Could not load your bank settings.');
        setStep('view');
      }
    })();
  }, []);

  useEffect(() => {
    if (step !== 'edit' || banks) return;
    getNgnBanks().then((r) => setBanks(r.ok ? r.banks || [] : []));
  }, [step, banks]);

  const shownBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    return (banks || []).filter((b) => !q || b.name.toLowerCase().includes(q)).slice(0, 60);
  }, [banks, bankQuery]);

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

  const submit = () =>
    run('save', async () => {
      if (!bankCode) throw new Error('Choose your bank.');
      if (!/^\d{10}$/.test(accountNumber)) throw new Error('Enter your 10-digit account number.');
      const r = await startNgnPayout(bankCode, accountNumber);
      if (!r.ok || !r.pending) throw new Error(r.error || 'Could not check that account.');
      setPending(r.pending);
      setCode('');
      setStep('code');
    });

  const confirm = () =>
    run('code', async () => {
      const r = await confirmNgnPayout(code.trim());
      if (!r.ok || !r.payout) throw new Error(r.error || 'That code did not work.');
      setPayout(r.payout);
      setPending(null);
      setStep('view');
      setNotice('Bank account saved. Buyers can now pay you in naira.');
    });

  return (
    <section id="bank-payout-card" className="rounded-[28px] border border-[var(--hairline)] bg-white/90 overflow-hidden">
      <div className="p-4 flex items-center gap-3 bg-[radial-gradient(130%_160%_at_0%_0%,#2f6b47_0%,#1a3326_55%,#0c1a12_100%)] text-white">
        <span className="w-10 h-10 rounded-2xl bg-[#c8f07e] text-[#1f3d2c] flex items-center justify-center shrink-0">
          <Landmark className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black leading-tight">Naira payouts (bank account)</p>
          <p className="text-[11px] text-white/70">Get paid in NGN for sales and referral commissions</p>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#c8f07e] bg-white/10 px-2 py-1 rounded-full shrink-0">
          <Lock className="w-3 h-3" /> Private
        </span>
      </div>

      <div className="p-4 space-y-3">
        {error && (
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        {notice && <div className="p-2.5 rounded-xl bg-brand-50 border border-brand-100 text-brand-800 text-xs font-semibold">{notice}</div>}

        {step === 'loading' && <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />}

        {step === 'view' && !available && <p className="text-xs text-slate-500">Naira payments are not available right now.</p>}

        {step === 'view' && available && payout && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                <Landmark className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900 truncate">{payout.accountName}</p>
                <p className="text-[11px] text-slate-500">
                  {payout.bankName} · {mask(payout.accountNumber)}
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-brand-600 ml-auto shrink-0" aria-label="Name checked with your bank" />
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Buyers never see this. They pay AgentsHQ escrow, and we send your share here after the buyer confirms delivery. Changing it pauses payouts for 48 hours for safety.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setStep('edit')} className="h-9 px-3.5 rounded-xl btn-ink text-xs font-black cursor-pointer">
                Change account
              </button>
              <button
                type="button"
                disabled={busy === 'remove'}
                onClick={() =>
                  run('remove', async () => {
                    const r = await removeNgnPayout();
                    if (!r.ok) throw new Error(r.error || 'Could not remove it.');
                    setPayout(null);
                  })
                }
                className="h-9 px-3.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Turn off naira payments
              </button>
            </div>
          </div>
        )}

        {step === 'view' && available && !payout && (
          <div className="space-y-2.5">
            <p className="text-xs text-slate-600 leading-relaxed">Add your Nigerian bank account so buyers can pay you in naira (card, transfer or USSD), held safely in AgentsHQ escrow until delivery.</p>
            <button id="btn-add-bank" type="button" onClick={() => setStep('edit')} className="btn-cta">
              Add bank account
              <span className="cta-dot">
                <Landmark className="w-4 h-4" />
              </span>
            </button>
          </div>
        )}

        {step === 'edit' && (
          <div className="space-y-2.5">
            <label className="block text-[11px] font-black text-slate-700">Bank</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="input-bank-search"
                type="text"
                value={bankQuery}
                onChange={(e) => setBankQuery(e.target.value)}
                placeholder={banks ? 'Search your bank…' : 'Loading banks…'}
                className="w-full pl-8 pr-3 py-2 text-xs glass-input rounded-xl text-slate-900"
              />
            </div>
            <div id="bank-list" className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {!banks && <div className="p-3 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading banks…</div>}
              {banks && !shownBanks.length && <div className="p-3 text-xs text-slate-500">No bank matches “{bankQuery}”.</div>}
              {shownBanks.map((b) => (
                <button
                  key={b.code}
                  type="button"
                  onClick={() => setBankCode(b.code)}
                  aria-pressed={bankCode === b.code}
                  className={`w-full text-left px-3 py-2 text-xs cursor-pointer ${bankCode === b.code ? 'bg-[#1f3d2c] text-white font-black' : 'text-slate-800 hover:bg-slate-50'}`}
                >
                  {b.name}
                </button>
              ))}
            </div>
            <label className="block text-[11px] font-black text-slate-700" htmlFor="input-account-number">
              Account number (NUBAN)
            </label>
            <input
              id="input-account-number"
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="0123456789"
              className="w-full px-3 py-2.5 text-sm font-bold tracking-wider glass-input rounded-xl text-slate-900"
            />
            <div className="flex gap-2">
              <button id="btn-bank-continue" type="button" disabled={busy === 'save'} onClick={submit} className="h-10 px-4 rounded-xl btn-ink text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
                {busy === 'save' && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Check account
              </button>
              <button type="button" onClick={() => setStep('view')} className="h-10 px-3 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">
                Cancel
              </button>
            </div>
            <p className="text-[10px] text-slate-400">We check the account name with your bank, then email you a code to confirm.</p>
          </div>
        )}

        {step === 'code' && pending && (
          <div className="space-y-2.5">
            <div className="p-3 rounded-2xl bg-brand-50 border border-brand-100">
              <p className="text-[10px] font-black uppercase tracking-wider text-brand-700">Account found</p>
              <p className="text-sm font-black text-slate-900">{pending.accountName}</p>
              <p className="text-[11px] text-slate-600">
                {pending.bankName} · {mask(pending.accountNumber)}
              </p>
            </div>
            <p className="text-xs text-slate-600 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-brand-600" /> If this is your account, enter the 6-digit code we emailed you.
            </p>
            <div className="flex gap-2">
              <input
                id="input-bank-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-32 px-3 py-2.5 text-sm font-black tracking-[0.3em] glass-input rounded-xl text-slate-900"
              />
              <button id="btn-bank-confirm" type="button" disabled={code.length !== 6 || busy === 'code'} onClick={confirm} className="h-10 px-4 rounded-xl btn-ink text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
                {busy === 'code' && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Confirm
              </button>
            </div>
            <button type="button" onClick={() => setStep('edit')} className="text-[11px] font-bold text-slate-500 underline cursor-pointer">
              Not my account: start again
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
