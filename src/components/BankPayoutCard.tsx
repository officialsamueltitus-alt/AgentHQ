import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Mail, ShieldCheck, AlertCircle, Landmark, Lock, Search, ChevronDown, Check } from 'lucide-react';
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
  // Bank picker: a search box that shows the chosen bank; the list opens on tap or typing.
  const [bankListOpen, setBankListOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const bankBoxRef = useRef<HTMLDivElement>(null);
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

  const selectedBank = useMemo(() => (banks || []).find((b) => b.code === bankCode) || null, [banks, bankCode]);
  const shownBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    // With a bank chosen and its name still in the box, show the whole list to pick another.
    const filter = selectedBank && bankQuery === selectedBank.name ? '' : q;
    const words = filter.split(/\s+/).filter(Boolean);
    return (banks || []).filter((b) => words.every((w) => b.name.toLowerCase().includes(w))).slice(0, 60);
  }, [banks, bankQuery, selectedBank]);

  const pickBank = (b: { name: string; code: string }) => {
    setBankCode(b.code);
    setBankQuery(b.name);
    setBankListOpen(false);
  };

  // Close the list when tapping anywhere else; put the chosen bank's name back if the box
  // was left with half-typed text.
  useEffect(() => {
    if (!bankListOpen) return;
    const onDown = (e: PointerEvent) => {
      if (bankBoxRef.current && !bankBoxRef.current.contains(e.target as Node)) {
        setBankListOpen(false);
        setBankQuery((q) => (selectedBank ? selectedBank.name : q));
      }
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [bankListOpen, selectedBank]);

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
    <section id="bank-payout-card" className="relative rounded-[28px] border border-[var(--hairline)] bg-white/90">
      <div className="p-4 flex items-center gap-3 rounded-t-[28px] bg-[radial-gradient(130%_160%_at_0%_0%,#ff4d5e_0%,#c8102e_55%,#7a0f26_100%)] text-white">
        <span className="w-10 h-10 rounded-2xl bg-[#ffe4e6] text-[#e11d2e] flex items-center justify-center shrink-0">
          <Landmark className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black leading-tight">Naira payouts (bank account)</p>
          <p className="text-[11px] text-white/70">Get paid in NGN for sales and referral commissions</p>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#ffe4e6] bg-white/10 px-2 py-1 rounded-full shrink-0">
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
              <button
                type="button"
                onClick={() => {
                  // Start from the current bank; tap the box to pick another.
                  setBankCode(payout.bankCode || '');
                  setBankQuery(payout.bankCode ? payout.bankName : '');
                  setAccountNumber('');
                  setStep('edit');
                }}
                className="h-9 px-3.5 rounded-xl btn-ink text-xs font-black cursor-pointer"
              >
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
            <label className="block text-[11px] font-black text-slate-700" htmlFor="input-bank-search">
              Bank
            </label>
            <div ref={bankBoxRef} className="relative">
              <div className="relative">
                {selectedBank && !bankListOpen ? (
                  <Check className="w-3.5 h-3.5 text-brand-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                ) : (
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
                <input
                  id="input-bank-search"
                  type="text"
                  role="combobox"
                  aria-expanded={bankListOpen}
                  aria-controls="bank-list"
                  aria-autocomplete="list"
                  autoComplete="off"
                  value={bankQuery}
                  onFocus={(e) => {
                    setBankListOpen(true);
                    setActiveIdx(0);
                    e.currentTarget.select();
                  }}
                  onClick={() => setBankListOpen(true)}
                  onChange={(e) => {
                    setBankQuery(e.target.value);
                    setBankListOpen(true);
                    setActiveIdx(0);
                    // The chosen bank stays chosen until another one is picked from the list.
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setBankListOpen(true);
                      setActiveIdx((i) => Math.min(i + 1, Math.max(shownBanks.length - 1, 0)));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setActiveIdx((i) => Math.max(i - 1, 0));
                    } else if (e.key === 'Enter' && bankListOpen && shownBanks[activeIdx]) {
                      e.preventDefault();
                      pickBank(shownBanks[activeIdx]);
                    } else if (e.key === 'Escape') {
                      setBankListOpen(false);
                      if (selectedBank) setBankQuery(selectedBank.name);
                    }
                  }}
                  placeholder={banks ? 'Search or choose your bank…' : 'Loading banks…'}
                  className={`w-full pl-8 pr-9 py-2.5 text-xs glass-input rounded-xl text-slate-900 ${selectedBank && !bankListOpen ? 'font-bold' : ''}`}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={bankListOpen ? 'Close bank list' : 'Show all banks'}
                  onClick={() => setBankListOpen((o) => !o)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${bankListOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
              {bankListOpen && (
                <div
                  id="bank-list"
                  role="listbox"
                  className="absolute left-0 right-0 top-full mt-1 z-20 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-[0_18px_40px_-18px_rgba(15,23,42,0.45)] divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1 duration-150"
                >
                  {!banks && (
                    <div className="p-3 text-xs text-slate-500 flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading banks…
                    </div>
                  )}
                  {banks && !shownBanks.length && <div className="p-3 text-xs text-slate-500">No bank matches “{bankQuery}”.</div>}
                  {shownBanks.map((b, i) => (
                    <button
                      key={b.code}
                      type="button"
                      role="option"
                      aria-selected={bankCode === b.code}
                      onMouseEnter={() => setActiveIdx(i)}
                      onClick={() => pickBank(b)}
                      className={`w-full flex items-center justify-between gap-2 text-left px-3 py-2.5 text-xs cursor-pointer ${
                        bankCode === b.code ? 'text-brand-700 font-black bg-brand-50' : i === activeIdx ? 'bg-slate-50 text-slate-900' : 'text-slate-800'
                      }`}
                    >
                      <span className="truncate">{b.name}</span>
                      {bankCode === b.code && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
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
