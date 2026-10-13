import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ExternalLink, KeyRound, UserPlus, Puzzle, Wallet, Coins, ShieldAlert } from 'lucide-react';
import { useBodyScrollLock } from '../../lib/scrollLock';
import { HiveMark } from './HiveMark';

const Link: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-black text-[#E31337] hover:underline">
    {children} <ExternalLink className="w-3 h-3" />
  </a>
);

const STEPS: { Icon: typeof UserPlus; title: string; body: React.ReactNode }[] = [
  {
    Icon: Wallet,
    title: 'Your Hive "wallet address" is your username',
    body: (
      <>
        On Hive there are no long wallet addresses. Your account name (for example <strong>@amaka.shop</strong>) is your wallet. It holds HBD (Hive's dollar, ≈ $1) and HIVE.
      </>
    ),
  },
  {
    Icon: UserPlus,
    title: 'Create a free Hive account',
    body: (
      <>
        Go to <Link href="https://signup.hive.io">signup.hive.io</Link> (Hive's official sign-up page) and pick an option, or sign up through a Hive app such as{' '}
        <Link href="https://ecency.com/signup">Ecency</Link>. Choose your username: that's the name you'll add here.
      </>
    ),
  },
  {
    Icon: KeyRound,
    title: 'Save your keys safely',
    body: (
      <>
        You'll get a master password and keys (owner, active, posting, memo). Write them down and keep them offline. Anyone with your active or owner key can take your funds.{' '}
        <strong>AgentsHQ will never ask for your keys or password.</strong>
      </>
    ),
  },
  {
    Icon: Puzzle,
    title: 'Install Hive Keychain (recommended)',
    body: (
      <>
        Get <Link href="https://hive-keychain.com">Hive Keychain</Link> for your browser or phone and import your account. It lets you pay in one tap and prove the account is yours, without typing keys
        into any website.
      </>
    ),
  },
  {
    Icon: HiveMark as unknown as typeof UserPlus,
    title: 'Add it on AgentsHQ',
    body: (
      <>
        In <strong>Wallet → Hive payments</strong>, type your username (without the @) and tap <strong>Continue</strong>. Enter the 6-digit code we email you. Then tap{' '}
        <strong>Verify with Hive Keychain</strong> to get the "Verified account" badge (free, nothing is sent).
      </>
    ),
  },
  {
    Icon: Coins,
    title: 'What you receive here',
    body: (
      <>
        Your sales, after the buyer confirms delivery and AgentsHQ releases the escrow (minus the $1 platform fee and any referral commission you offered), and the commissions you earn when people buy
        through your affiliate links. Check them any time on <Link href="https://hivehub.dev">HiveHub</Link>.
      </>
    ),
  },
];

// Step-by-step guide to getting a Hive account and adding it as your AgentsHQ payout wallet.
export const HiveGuideModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  useBodyScrollLock(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[140] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 animate-in fade-in duration-150" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="hive-guide-title">
      <div
        id="hive-guide-modal"
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-4 text-white bg-[radial-gradient(120%_140%_at_0%_0%,#5c0a1d_0%,#0f172a_60%,#1e1b4b_100%)] flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <HiveMark className="w-5 h-5" />
            </span>
            <div>
              <h3 id="hive-guide-title" className="text-base font-black leading-tight">
                Get and add your Hive wallet
              </h3>
              <p className="text-[11px] text-white/70">About 5 minutes · free</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close guide" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
        <ol className="p-5 overflow-y-auto space-y-4 overscroll-contain">
          {STEPS.map(({ Icon, title, body }, i) => (
            <li key={title} className="flex gap-3">
              <span className="relative shrink-0">
                <span className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-100 text-[#E31337] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">{i + 1}</span>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900">{title}</p>
                <p className="text-[12px] text-slate-600 leading-relaxed mt-0.5">{body}</p>
              </div>
            </li>
          ))}
          <li className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            Double-check the spelling of your username. Payments and commissions go to exactly the account you add.
          </li>
        </ol>
        <div className="p-4 border-t border-slate-100">
          <button type="button" onClick={onClose} className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-black cursor-pointer">
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
