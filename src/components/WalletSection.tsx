import React, { useEffect, useState } from 'react';
import { Wallet, ArrowDownCircle, ArrowUpCircle, PauseCircle, Loader2, RefreshCw } from 'lucide-react';
import { getWallet, requestWithdrawal, WalletTransaction } from '../lib/api';
import { EscrowOrders } from './hive/EscrowOrders';
import { BankPayoutCard } from './BankPayoutCard';
import { HivePayoutCard } from './hive/HivePayoutCard';
import { ReferralCommissions } from './hive/ReferralCommissions';

// Wallet balances are real money tracked on the backend, shown in the currency they were
// credited in and never converted to the user's display currency (that conversion is only
// for browsing listing prices). Listing credits are $5 each; older credits were in ₦.
const formatNaira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`;
const formatUsd = (amount: number) =>
  `$${amount.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
const formatTx = (tx: WalletTransaction) => (tx.currency === 'USD' ? formatUsd(tx.amount) : formatNaira(tx.amount));

export const WalletSection: React.FC = () => {
  const [usdBalance, setUsdBalance] = useState<number | null>(null);
  const [nairaBalance, setNairaBalance] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [withdrawStatus, setWithdrawStatus] = useState<'idle' | 'paused'>('idle');

  const loadWallet = async () => {
    setLoading(true);
    setError('');
    const result = await getWallet();
    if (result.ok) {
      setUsdBalance(result.usdBalance ?? 0);
      setNairaBalance(result.balance ?? 0);
      setTransactions(result.transactions || []);
    } else {
      setError(result.error || 'Could not load your wallet.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleWithdraw = async () => {
    setWithdrawStatus('paused');
    await requestWithdrawal(); // server-authoritative — always confirms paused right now
  };

  return (
    <div className="page-in space-y-5">
      {/* Balance card */}
      <div className="wallet-balance relative overflow-hidden rounded-[26px] p-5 sm:p-6 text-white">
        <div aria-hidden="true" className="glow-pulse absolute -top-20 -right-16 w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(255,77,94,0.55),transparent_65%)]" />
        <div aria-hidden="true" className="absolute -bottom-24 -left-10 w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.08),transparent_65%)]" />
        <div className="relative flex items-center justify-between mb-6">
          <span className="inline-flex items-center gap-2 h-8 pl-1 pr-3 rounded-full bg-white/10 text-[12px] font-semibold text-white/85">
            <span className="w-6 h-6 rounded-full bg-[#e11d2e] flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5" />
            </span>
            AgentsHQ wallet
          </span>
          <button
            type="button"
            onClick={loadWallet}
            title="Refresh"
            aria-label="Refresh wallet"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="relative">
          <p className="text-[12px] font-medium text-white/60">Available balance</p>
          {loading ? (
            <div className="h-11 w-40 mt-1 rounded-xl bg-white/10 animate-pulse" />
          ) : (
            <span className="block font-display text-[44px] sm:text-[52px] leading-none mt-1">{usdBalance !== null ? formatUsd(usdBalance) : '—'}</span>
          )}
          <p className="text-[12px] text-white/60 mt-2">
            $5 for every listing you publish
            {!loading && nairaBalance > 0 && <span className="block mt-0.5">+ {formatNaira(nairaBalance)} from earlier listing credits</span>}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-red-50 ring-1 ring-red-200 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Get paid: naira (bank) and Hive; track escrow orders and commissions */}
      <BankPayoutCard />
      <HivePayoutCard />
      <EscrowOrders />
      <ReferralCommissions />

      {/* Withdraw */}
      <div className="p-4 rounded-[22px] bg-white ring-1 ring-[var(--hairline)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-slate-900 block">Withdraw funds</span>
            <p className="text-[11px] text-slate-500 mt-0.5">Cash out your wallet balance to your bank account.</p>
          </div>
          <button
            type="button"
            onClick={handleWithdraw}
            disabled={withdrawStatus === 'paused'}
            className={`shrink-0 inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-[12.5px] font-semibold transition-colors ${
              withdrawStatus === 'paused' ? 'bg-amber-100 text-amber-700 cursor-not-allowed' : 'btn-ink cursor-pointer'
            }`}
          >
            {withdrawStatus === 'paused' ? (
              <>
                <PauseCircle className="w-3.5 h-3.5" />
                <span>Paused</span>
              </>
            ) : (
              <span>Withdraw</span>
            )}
          </button>
        </div>
        {withdrawStatus === 'paused' && (
          <p className="text-[11.5px] text-amber-800 bg-amber-50 ring-1 ring-amber-200 rounded-2xl px-3 py-2.5 mt-3">
            Withdrawals are temporarily paused while we finish setting up payouts. Your balance is safe and keeps
            growing — you'll be notified the moment withdrawals reopen.
          </p>
        )}
      </div>

      {/* Transaction History */}
      <div>
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-slate-900 block mb-2.5">Transaction history</span>
        {loading ? (
          <div className="flex items-center justify-center py-10 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8 bg-white rounded-[22px] ring-1 ring-[var(--hairline)]">
            No transactions yet. Publish a listing to earn your first $5!
          </p>
        ) : (
          <div className="rounded-[22px] bg-white ring-1 ring-[var(--hairline)] divide-y divide-[var(--hairline)] overflow-hidden">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-3.5 py-3"
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      tx.type === 'credit' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-600'
                    }`}
                  >
                    {tx.type === 'credit' ? (
                      <ArrowDownCircle className="w-4 h-4" />
                    ) : (
                      <ArrowUpCircle className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-semibold text-slate-900 block truncate">{tx.reason}</span>
                    {tx.postTitle && (
                      <span className="text-[10px] text-slate-400 block truncate">{tx.postTitle}</span>
                    )}
                  </div>
                </div>
                <span
                  className={`text-[13px] font-bold tracking-[-0.01em] shrink-0 ${tx.type === 'credit' ? 'text-emerald-600' : 'text-brand-600'}`}
                >
                  {tx.type === 'credit' ? '+' : '-'}
                  {formatTx(tx)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
