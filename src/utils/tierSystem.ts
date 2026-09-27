import { PosterProfile, AppNotification } from '../types';

export interface TierTaskProgress {
  id: string;
  label: string;
  description: string;
  current: number;
  target: number;
  unit?: string;
  completed: boolean;
}

export interface TierDefinition {
  level: 0 | 1 | 2;
  title: string;
  shortTitle: string;
  badge: string;
  tagline: string;
  description: string;
  color: {
    bg: string;
    text: string;
    border: string;
    glow: string;
    gradient: string;
  };
  perks: string[];
}

export const TIER_DEFINITIONS: Record<0 | 1 | 2, TierDefinition> = {
  0: {
    level: 0,
    title: 'Level 0: Starter Agent',
    shortTitle: 'Starter (Zero Role)',
    badge: 'Starter',
    tagline: 'Standard Marketplace Access',
    description: 'Every new agent begins here. Complete inventory and client satisfaction tasks to climb the tier ranks.',
    color: {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-300',
      glow: 'shadow-slate-200',
      gradient: 'from-slate-100 to-slate-200',
    },
    perks: [
      'Standard marketplace browsing and contact access',
      'Community listing visibility in standard search',
      'Direct buyer messaging access',
    ],
  },
  1: {
    level: 1,
    title: 'Tier 1: Verified Vanguard',
    shortTitle: 'Tier 1 • Vanguard',
    badge: 'Tier 1 Vanguard',
    tagline: 'Pro Syndicate Partner',
    description: 'Reachable through pure hustle — publish listings, land your first client review, and keep a solid rating. No paid verification required.',
    color: {
      bg: 'bg-indigo-50',
      text: 'text-indigo-800',
      border: 'border-indigo-300',
      glow: 'shadow-indigo-500/20',
      gradient: 'from-indigo-600 to-blue-600',
    },
    perks: [
      'Verified Vanguard Silver badge on all posts and profile',
      'Priority listing placement in explore feed',
      'Direct buyer lead notifications',
      'Instant WhatsApp booking integration',
    ],
  },
  2: {
    level: 2,
    title: 'Tier 2: Premier Syndicate Titan',
    shortTitle: 'Tier 2 • Titan (MAX)',
    badge: 'Tier 2 Titan (MAX)',
    tagline: 'Grand Ambassador • Pinnacle Rank',
    description: 'The highest achievable rank on AgentsHQ — requires paid verification plus elite-level listing volume and reputation. Exclusive to top-performing dealmakers.',
    color: {
      bg: 'bg-amber-50',
      text: 'text-amber-900',
      border: 'border-amber-300',
      glow: 'shadow-amber-500/25',
      gradient: 'from-amber-500 via-red-500 to-rose-600',
    },
    perks: [
      'Gold Titan Crown badge displayed across marketplace',
      'Billboard spotlight header positioning on feed',
      'VIP client deal flow priority & direct syndication',
      'Dedicated listing support and premium search pinning',
    ],
  },
};

/**
 * Computes task criteria and progress for Tier 1 and Tier 2 based on site activity.
 * Tier 1 (Vanguard) is reachable through pure activity — no paid verification required.
 * Tier 2 (Titan) is the elite tier — it requires paid verification PLUS a much higher
 * activity and reputation bar, so the two tiers are genuinely different in kind, not
 * just in numbers.
 */
export function getTierProgress(
  user: PosterProfile,
  postsCount: number,
  targetTier: 1 | 2
): {
  tasks: TierTaskProgress[];
  allCompleted: boolean;
  completionPercentage: number;
} {
  const rating = user.rating ?? 0;
  const reviews = user.reviewCount ?? 0;

  if (targetTier === 1) {
    const targetListings = 2;
    const targetRating = 4.0;

    const task1: TierTaskProgress = {
      id: 'task-listing-t1',
      label: 'Publish 2+ Active Listings',
      description: 'List any property, service, car, or item on the platform',
      current: Math.min(postsCount, targetListings),
      target: targetListings,
      completed: postsCount >= targetListings,
    };

    const task2: TierTaskProgress = {
      id: 'task-rating-t1',
      label: 'Achieve 4.0+ Rating or Verified Status',
      description: 'Receive positive client feedback, or activate verification for an instant pass',
      current: user.verified ? targetRating : Math.min(5.0, rating),
      target: targetRating,
      unit: '★',
      completed: user.verified || rating >= targetRating,
    };

    const task3: TierTaskProgress = {
      id: 'task-review-t1',
      label: 'Receive 1+ Client Review',
      description: 'Get at least one real client review to prove active dealmaking',
      current: Math.min(reviews, 1),
      target: 1,
      unit: 'reviews',
      completed: reviews >= 1,
    };

    const tasks = [task1, task2, task3];
    const completedCount = tasks.filter((t) => t.completed).length;
    return {
      tasks,
      allCompleted: completedCount === tasks.length,
      completionPercentage: Math.round((completedCount / tasks.length) * 100),
    };
  }

  // Target Tier 2 (MAX ROLE) — elite tier: paid verification is a hard requirement,
  // plus a much higher listings and reputation bar than Tier 1.
  const targetListings = 5;
  const targetReviews = 5;
  const targetRating = 4.8;

  const task1: TierTaskProgress = {
    id: 'task-listing-t2',
    label: 'Publish 5+ Active Listings',
    description: 'Demonstrate active inventory leadership in your category',
    current: Math.min(postsCount, targetListings),
    target: targetListings,
    completed: postsCount >= targetListings,
  };

  const task2: TierTaskProgress = {
    id: 'task-verified-t2',
    label: 'Hold Verified Agent Status',
    description: 'Activate paid verification — required for the elite tier, no alternate path',
    current: user.verified ? 1 : 0,
    target: 1,
    completed: !!user.verified,
  };

  const task3: TierTaskProgress = {
    id: 'task-reviews-t2',
    label: 'Maintain 4.8+ Rating & 5+ Client Reviews',
    description: 'Exemplify stellar service and verified customer satisfaction',
    current: Math.min(reviews, targetReviews),
    target: targetReviews,
    unit: 'reviews',
    completed: rating >= targetRating && reviews >= targetReviews,
  };

  const tasks = [task1, task2, task3];
  const completedCount = tasks.filter((t) => t.completed).length;
  return {
    tasks,
    allCompleted: completedCount === tasks.length,
    completionPercentage: Math.round((completedCount / tasks.length) * 100),
  };
}

/**
 * Evaluates the highest eligible tier for a user based on site tasks.
 * Max tier is strictly 2.
 */
export function evaluateUserEligibleTier(user: PosterProfile, postsCount: number): 0 | 1 | 2 {
  const t2 = getTierProgress(user, postsCount, 2);
  if (t2.allCompleted) return 2;

  const t1 = getTierProgress(user, postsCount, 1);
  if (t1.allCompleted) return 1;

  return 0; // Starts from zero role
}
