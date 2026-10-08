import React, { useEffect, useState } from 'react';
import { Wallet, ArrowDownCircle, ArrowUpCircle, PauseCircle, Loader2, RefreshCw } from 'lucide-react';
import { getWallet, requestWithdrawal, WalletTransaction } from '../lib/api';
import { SolanaPayoutCard } from './solana/SolanaPayoutCard';
import { SolanaOrders } from './solana/SolanaOrders';
import { HivePayoutCard } from './solana/HivePayoutCard';
import { ReferralCommissions } from './solana/ReferralCommissions';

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
    <div className="space-y-5">
      {/* Balance Card */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-lg relative overflow-hidden">
        <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-white/10" />
        <div className="relative flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-100">AgentsHQ Wallet</span>
          </div>
          <button
            type="button"
            onClick={loadWallet}
            title="Refresh"
            className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="relative">
          {loading ? (
            <div className="h-9 w-32 rounded-lg bg-white/15 animate-pulse" />
          ) : (
            <span className="text-3xl sm:text-4xl font-black tracking-tight">
              {usdBalance !== null ? formatUsd(usdBalance) : '—'}
            </span>
          )}
          <p className="text-[11px] text-emerald-100 mt-1">
            Available balance · $5 for every listing you publish
            {!loading && nairaBalance > 0 && <span className="block mt-0.5">+ {formatNaira(nairaBalance)} from earlier listing credits</span>}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Crypto payments: receive on Solana and/or Hive, and track those orders */}
      <SolanaPayoutCard />
      <HivePayoutCard />
      <SolanaOrders />
      <ReferralCommissions />

      {/* Withdraw */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-black text-slate-700 block">Withdraw Funds</span>
            <p className="text-[11px] text-slate-500 mt-0.5">Cash out your wallet balance to your bank account.</p>
          </div>
          <button
            type="button"
            onClick={handleWithdraw}
            disabled={withdrawStatus === 'paused'}
            className={`shrink-0 inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-black transition-colors ${
              withdrawStatus === 'paused'
                ? 'bg-amber-100 text-amber-700 cursor-not-allowed'
                : 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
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
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
            Withdrawals are temporarily paused while we finish setting up payouts. Your balance is safe and keeps
            growing — you'll be notified the moment withdrawals reopen.
          </p>
        )}
      </div>

      {/* Transaction History */}
      <div>
        <span className="text-xs font-black text-slate-700 block mb-2.5">Transaction History</span>
        {loading ? (
          <div className="flex items-center justify-center py-10 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8 bg-slate-50 rounded-2xl border border-slate-200">
            No transactions yet. Publish a listing to earn your first $5!
          </p>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200/90"
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      tx.type === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                    }`}
                  >
                    {tx.type === 'credit' ? (
                      <ArrowDownCircle className="w-4 h-4" />
                    ) : (
                      <ArrowUpCircle className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 block truncate">{tx.reason}</span>
                    {tx.postTitle && (
                      <span className="text-[10px] text-slate-400 block truncate">{tx.postTitle}</span>
                    )}
                  </div>
                </div>
                <span
                  className={`text-xs font-black shrink-0 ${tx.type === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}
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
