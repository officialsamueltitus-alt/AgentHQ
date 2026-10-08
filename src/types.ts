export type Category = string;

export interface CategoryItem {
  id: string;
  label: string;
  isCustom?: boolean;
}

export interface SocialLinks {
  whatsapp?: string;
  facebook?: string;
  x?: string;         // X / Twitter
  linkedin?: string;
  tiktok?: string;
  phone?: string;
  email?: string;
}

export interface UserReview {
  id: string;
  authorId?: string;
  authorName: string;
  authorAvatar?: string;
  rating: number; // 1 - 5
  comment: string;
  date: string;
}

export interface PosterProfile {
  id: string;
  name: string;
  handle?: string;
  avatar: string;
  coverImage?: string;
  headline: string;
  location: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  verificationPlan?: 'monthly' | 'yearly';
  verificationExpiry?: string;
  socials: SocialLinks;
  reviews?: UserReview[];
  tier?: 0 | 1 | 2;              // 0: Unranked (Zero Role), 1: Tier 1, 2: Tier 2 (MAX)
  referralsCount?: number;
  affiliateSalesCount?: number;
  affiliateEarnings?: number;
  referralCode?: string;
  // Auth-related fields (custom backend auth + Firestore profile storage)
  authUid?: string;               // Backend account UID, links this profile to a login
  email?: string;                 // Login email (private — distinct from socials.email, the public contact address)
  businessName?: string;          // Optional business/agency name given at signup
  emailVerified?: boolean;        // True once the OTP verification step is completed
  listingsCount?: number;
  joinedAt?: number | null;
  acceptsSolana?: boolean;        // seller has a Solana Pay payout wallet
  solanaId?: { address: string; explorer: string } | null; // public ID: its Solscan page lists their sales + commissions
  solanaWalletVerified?: boolean; // seller proved they own that wallet (signed a message)
  acceptsHive?: boolean;          // seller has a Hive payout account
  hiveAccountVerified?: boolean;  // seller proved they own that account (Keychain signature)
}

export interface AppNotification {
  id: string;
  type: 'tier_upgrade' | 'system' | 'inquiry' | 'lead' | 'affiliate_sale';
  title: string;
  message: string;
  productTitle?: string;
  productId?: string;
  productOwnerId?: string;
  referrerName?: string;
  referrerId?: string;
  timestamp: string;
  createdAtMs?: number;
  read: boolean;
  amount?: string;
}

export interface ListingPost {
  id: string;
  title: string;
  category: Category;
  type: 'Rent' | 'Let' | 'Hire' | 'Buy' | 'Solution';
  price: string;
  pricePeriod?: string; // e.g. '/month', '/cut', '/hour', 'total'
  priceAmount?: number;   // amount in priceCurrency (listings posted with a currency)
  priceCurrency?: string; // NGN, USD, GBP, EUR, GHS, KES, ZAR, CAD
  location: string;
  neighborhood: string;
  images: string[];
  description: string;
  features: string[];
  poster: PosterProfile;
  likesCount: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
  sharesCount: number;
  createdAt: string;      // human-readable ("2h ago")
  createdAtMs?: number;   // when it was posted
  isFeatured?: boolean;   // Featured Boost active
  featuredUntil?: number; // when the boost ends
  categoryLabel?: string; // display name for a custom category
  badge?: string;
  availability: 'Available Now' | 'Taking Bookings' | 'Open For Inspection' | 'Immediate Hire';
  affiliateCommission?: string; // Optional note about the commission (older listings: the whole description)
  affiliateCommissionAmount?: number;   // what a promoter earns for bringing a buyer/tenant/client
  affiliateCommissionCurrency?: 'NGN' | 'USD';
  // Solana registry record: this listing's fingerprint anchored on-chain.
  chain?: { signature: string; hash: string; at: number; cluster?: string };
  chainSalesCount?: number;
  hiveChain?: { trxId: string; hash: string; at: number };
}
