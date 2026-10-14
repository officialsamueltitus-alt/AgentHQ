import React, { useState } from 'react';
import { 
  Award, 
  ShieldCheck, 
  Crown, 
  CheckCircle2, 
  Circle, 
  ArrowRight, 
  Sparkles, 
  Zap,
  Lock,
  CheckCircle,
  Gift,
  Users,
  Copy,
  Check as CheckIcon
} from 'lucide-react';
import { PosterProfile } from '../types';
import { 
  TIER_DEFINITIONS, 
  getTierProgress, 
  evaluateUserEligibleTier 
} from '../utils/tierSystem';
import { useCurrency } from '../utils/currency';
import { copyText } from '../lib/clipboard';

interface UserTierDashboardProps {
  user: PosterProfile;
  currentUser: PosterProfile;
  postsCount: number;
  onUpdateUser: (updatedUser: PosterProfile) => void;
}

export const UserTierDashboard: React.FC<UserTierDashboardProps> = ({
  user,
  currentUser,
  postsCount,
  onUpdateUser,
}) => {
  const isOwner = currentUser.id === user.id;
  // Current tier: 0, 1, or 2 (MAX 2)
  const currentTier = (user.tier !== undefined ? user.tier : evaluateUserEligibleTier(user, postsCount)) as 0 | 1 | 2;
  const currentTierInfo = TIER_DEFINITIONS[currentTier];

  // Target next tier: if 0 -> target 1; if 1 -> target 2; if 2 -> maxed out
  const targetTier = currentTier === 0 ? 1 : currentTier === 1 ? 2 : null;
  const progressData = targetTier && isOwner ? getTierProgress(user, postsCount, targetTier) : null;

  const [selectedTierTab, setSelectedTierTab] = useState<0 | 1 | 2>(currentTier);
  const [upgrading, setUpgrading] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const { formatPrice } = useCurrency();

  const handleCopyReferralCode = () => {
    if (!user.referralCode) return;
    copyText(user.referralCode).then((ok) => {
      if (!ok) return;
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    });
  };

  const canClaimUpgrade = targetTier !== null && progressData?.allCompleted;

  const handleClaimUpgrade = () => {
    if (!targetTier || !progressData?.allCompleted) return;
    setUpgrading(true);
    setTimeout(() => {
      const nextTier = targetTier as 1 | 2;
      const updated: PosterProfile = {
        ...user,
        tier: nextTier,
      };
      onUpdateUser(updated);
      setSelectedTierTab(nextTier);
      setUpgrading(false);
    }, 400);
  };

  // 1. EXTERNAL USER VIEW: Show only the user's role and included privileges — NO earnings or activity breakdown
  if (!isOwner) {
    return (
      <div id="external-user-role-card" className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-zinc-900 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-extrabold tracking-widest uppercase bg-brand-600/90 text-white px-2 py-0.5 rounded-md">
                  {user.verified ? 'Verified Member Role' : 'Member Role'}
                </span>
                <span className="text-[10px] text-slate-300 font-bold bg-white/10 px-2 py-0.5 rounded-md">
                  {currentTierInfo.badge}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center space-x-2">
                <span>{user.name}&apos;s Credential Status</span>
              </h3>
              <p className="text-xs text-slate-300">
                Official role classification on the AgentsHQ Syndicate network.
              </p>
            </div>

            {/* Role Badge */}
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 sm:px-4 sm:py-3 flex items-center space-x-3 shrink-0">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md ${
                currentTier === 2 
                  ? 'bg-gradient-to-tr from-amber-500 to-rose-600' 
                  : currentTier === 1 
                  ? 'bg-gradient-to-tr from-indigo-500 to-blue-600' 
                  : 'bg-slate-700'
              }`}>
                {currentTier === 2 ? (
                  <Crown className="w-5 h-5 text-amber-200" />
                ) : currentTier === 1 ? (
                  <ShieldCheck className="w-5 h-5 text-indigo-100" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Official Role
                </span>
                <span className="text-sm font-black text-white block leading-tight">
                  {currentTierInfo.title}
                </span>
                <span className="text-[10px] text-emerald-400 font-semibold">
                  {user.verified ? 'Verified Active Member' : 'Active Member'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Role Privileges & Capabilities */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div>
              <span className="text-base font-black text-slate-900 block">
                {currentTierInfo.title}
              </span>
              <span className="text-xs text-slate-500">
                {currentTierInfo.tagline}
              </span>
            </div>
            <p className="text-xs text-slate-600 pt-1 border-t border-slate-200">
              {currentTierInfo.description}
            </p>
            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-2">
                Active Privileges & Credentials:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentTierInfo.perks.map((perk, i) => (
                  <div key={i} className="flex items-center space-x-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center space-x-2 text-slate-500 text-xs">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Activity breakdown, performance metrics, and financial records are private to the account holder.</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. OWNER VIEW: Full progression, tier upgrade claiming, perks explorer (NO prototype writeups/sandboxes)
  return (
    <div id="competitive-tier-system-card" className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Header Banner */}
      <div className="p-4 sm:p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-zinc-900 text-white relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-extrabold tracking-widest uppercase bg-brand-600/90 text-white px-2.5 py-0.5 rounded-md">
                Competitive Role System
              </span>
              <span className="text-[10px] text-slate-300 font-bold bg-white/10 px-2 py-0.5 rounded-md">
                Max 2 Tier Roles
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center space-x-2">
              <span>AgentsHQ Syndicate Hierarchy</span>
            </h3>
            <p className="text-xs text-slate-300 max-w-xl">
              Every member begins at <strong className="text-white">Zero Role (Unranked)</strong>. Complete real platform tasks to promote your account to the maximum Tier 2 rank.
            </p>
          </div>

          {/* Current Tier Status Badge */}
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 sm:px-4 sm:py-3 flex items-center space-x-3 shrink-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md ${
              currentTier === 2 
                ? 'bg-gradient-to-tr from-amber-500 to-rose-600' 
                : currentTier === 1 
                ? 'bg-gradient-to-tr from-indigo-500 to-blue-600' 
                : 'bg-slate-700'
            }`}>
              {currentTier === 2 ? (
                <Crown className="w-5 h-5 text-amber-200" />
              ) : currentTier === 1 ? (
                <ShieldCheck className="w-5 h-5 text-indigo-100" />
              ) : (
                <Circle className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Current Role
              </span>
              <span className="text-sm font-black text-white block leading-tight">
                {currentTierInfo.shortTitle}
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold">
                {user.verified ? 'Verified Active Agent' : 'Active Agent'}
              </span>
            </div>
          </div>
        </div>

        {/* 3-Tier Step Track (0, 1, 2 MAX) */}
        <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-3 gap-1.5 sm:gap-2">
          {([0, 1, 2] as const).map((tierLevel) => {
            const def = TIER_DEFINITIONS[tierLevel];
            const isCurrent = currentTier === tierLevel;
            return (
              <button
                key={tierLevel}
                type="button"
                onClick={() => setSelectedTierTab(tierLevel)}
                className={`relative text-left p-2 sm:p-3 rounded-xl border transition-all cursor-pointer ${
                  selectedTierTab === tierLevel
                    ? 'bg-white/20 border-white/40 shadow-sm'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-300 truncate">
                    {tierLevel === 0 ? 'Role 0' : tierLevel === 1 ? 'Tier 1' : 'Tier 2 (MAX)'}
                  </span>
                  {isCurrent && (
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  )}
                </div>
                <div className="font-bold text-xs text-white truncate">
                  {tierLevel === 0 ? 'Starter' : tierLevel === 1 ? 'Vanguard' : 'Titan'}
                </div>
                <div className="text-[9px] sm:text-[10px] text-slate-400 font-medium mt-0.5 truncate">
                  {def.badge}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Body */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* Affiliate & Referral Earnings (Owner Only) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-black text-slate-900">Affiliate & Referral Earnings</h4>
                <p className="text-[11px] text-slate-500">Only visible to you</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mb-4">
            <div className="p-3 rounded-xl bg-white border border-emerald-200/70 text-center">
              <span className="text-lg sm:text-xl font-black text-emerald-700 block">
                {formatPrice(`₦${(user.affiliateEarnings ?? 0).toLocaleString()}`)}
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mt-0.5">
                Total Earned
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-emerald-200/70 text-center">
              <span className="text-lg sm:text-xl font-black text-slate-900 block">
                {user.affiliateSalesCount ?? 0}
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mt-0.5">
                Affiliate Sales
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-emerald-200/70 text-center">
              <span className="text-lg sm:text-xl font-black text-slate-900 block">
                {user.referralsCount ?? 0}
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mt-0.5">
                Referrals
              </span>
            </div>
          </div>

          {user.referralCode && (
            <div className="p-3 rounded-xl bg-white border border-emerald-200/70 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-2 min-w-0">
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Your Referral Code
                  </span>
                  <span className="text-sm font-black text-slate-900 tracking-wide truncate block">
                    {user.referralCode}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyReferralCode}
                className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black shrink-0 transition-all cursor-pointer active:scale-97"
              >
                {codeCopied ? (
                  <>
                    <CheckIcon className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Next Tier Upgrade Progression Box (if not maxed out) */}
        {targetTier !== null && progressData && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/40 border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Next Role Progression
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs font-extrabold text-indigo-700 uppercase tracking-wider">
                    {TIER_DEFINITIONS[targetTier].title}
                  </span>
                </div>
                <h4 className="text-sm sm:text-base font-black text-slate-900 mt-0.5">
                  Complete Tasks to Upgrade Role ({progressData.completionPercentage}% Complete)
                </h4>
              </div>

              {/* Claim Upgrade Button */}
              <div>
                <button
                  type="button"
                  onClick={handleClaimUpgrade}
                  disabled={!canClaimUpgrade || upgrading}
                  className={`w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    canClaimUpgrade
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-600/20 scale-102'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span>
                    {canClaimUpgrade 
                      ? `Claim Upgrade to Tier ${targetTier}!` 
                      : `Tasks Incomplete (${progressData.tasks.filter((t) => t.completed).length}/${progressData.tasks.length})`}
                  </span>
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden mb-5">
              <div
                className="bg-gradient-to-r from-brand-600 to-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressData.completionPercentage}%` }}
              />
            </div>

            {/* Checklist of Tasks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {progressData.tasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    task.completed
                      ? 'bg-emerald-50/60 border-emerald-200 text-slate-900'
                      : 'bg-white border-slate-200/90 text-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      task.completed ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
                    }`}>
                      {task.completed ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        <Circle className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold block truncate">{task.label}</span>
                      <span className="text-[11px] text-slate-500 block truncate">{task.description}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <span className={`text-xs font-black block font-mono ${
                      task.completed ? 'text-emerald-700' : 'text-slate-700'
                    }`}>
                      {task.current}/{task.target}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      {task.completed ? 'Goal reached' : `${Math.max(0, task.target - task.current)} needed`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Max Tier Reached Ribbon (Tier 2) */}
        {currentTier === 2 && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-rose-50 border border-amber-200 flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Crown className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="text-sm font-black text-amber-950">Maximum Rank Achieved: Premier Syndicate Titan</h4>
                <span className="text-[10px] font-extrabold bg-amber-200 text-amber-900 px-2 py-0.5 rounded uppercase">
                  Pinnacle Tier 2
                </span>
              </div>
              <p className="text-xs text-amber-800 mt-0.5">
                You have reached the highest competitive tier on the network. Enjoy elite syndicate status and top spotlight search indexing.
              </p>
            </div>
          </div>
        )}

        {/* Selected Tier Details & Perks Explorer */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold text-brand-600 uppercase tracking-wider">
              Role Perks & Privileges ({TIER_DEFINITIONS[selectedTierTab].title})
            </h4>
            <span className="text-xs text-slate-400">
              {selectedTierTab === currentTier ? '(Your Current Role)' : selectedTierTab > currentTier ? '(Locked Role)' : '(Completed Role)'}
            </span>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-base font-black text-slate-900 block">
                  {TIER_DEFINITIONS[selectedTierTab].title}
                </span>
                <span className="text-xs text-slate-500">
                  {TIER_DEFINITIONS[selectedTierTab].tagline}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Credential Level
                </span>
                <span className="text-sm font-black text-indigo-600">
                  {TIER_DEFINITIONS[selectedTierTab].badge}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 pt-1 border-t border-slate-200">
              {TIER_DEFINITIONS[selectedTierTab].description}
            </p>

            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-2">
                Included Privileges:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TIER_DEFINITIONS[selectedTierTab].perks.map((perk, i) => (
                  <div key={i} className="flex items-center space-x-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
