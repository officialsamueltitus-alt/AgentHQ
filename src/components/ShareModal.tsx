import React, { useEffect, useState } from 'react';
import { categoryName } from '../data/categories';
import { 
  X as CloseIcon, 
  Copy, 
  Check, 
  Share2,
  AlertTriangle,
  Wallet,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { getMyHive } from '../lib/hive';
import { ListingPost, PosterProfile } from '../types';
import { useCurrency } from '../utils/currency';
import { BACKEND_URL } from '../lib/api';
import { copyText } from '../lib/clipboard';

interface ShareModalProps {
  post: ListingPost;
  isOpen: boolean;
  onClose: () => void;
  currentUser?: PosterProfile;
  zIndex?: string;
  // Fired once a link is actually copied or shared (not when the modal merely opens).
  onShared?: (method: string) => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  post,
  isOpen,
  onClose,
  currentUser,
  zIndex = 'z-[75]',
  onShared,
}) => {
  const [copied, setCopied] = useState(false);
  const { formatPrice } = useCurrency();

  // Referral commissions are paid automatically to the referrer's Hive account when the
  // escrow releases the sale. Someone sharing a commission listing without a Hive payout
  // address is told first: the commission for any sale from their link would be lost.
  const isOwner = !!currentUser && currentUser.id === post.poster.id;
  const hasCommission = Number(post.affiliateCommissionAmount) > 0;
  const isAffiliateLink = !!currentUser?.referralCode && hasCommission && !isOwner;
  const [walletState, setWalletState] = useState<'checking' | 'missing' | 'ready' | 'unknown'>('checking');
  const [acknowledged, setAcknowledged] = useState(false);
  useEffect(() => {
    if (!isOpen || !isAffiliateLink) return;
    let alive = true;
    setWalletState('checking');
    setAcknowledged(false);
    getMyHive().then((r) => {
      if (!alive) return;
      if (!r.ok) setWalletState('unknown');
      else setWalletState(r.payout && r.payout.account ? 'ready' : 'missing');
    });
    return () => {
      alive = false;
    };
  }, [isOpen, isAffiliateLink, post.id]);
  const gateLink = isAffiliateLink && (walletState === 'checking' || (walletState === 'missing' && !acknowledged));

  if (!isOpen) return null;

  const referralParams = currentUser?.referralCode
    ? `&ref=${encodeURIComponent(currentUser.referralCode)}&refUserId=${encodeURIComponent(currentUser.id)}`
    : '';

  // Shared links go through the backend's preview page so WhatsApp, X and Facebook show
  // the listing photo plus its ✔ Verified / 🔥 Featured marks, then open the site.
  const shareUrl = BACKEND_URL
    ? `${BACKEND_URL}/s/${encodeURIComponent(post.id)}${referralParams ? `?${referralParams.slice(1)}` : ''}`
    : `${window.location.origin}${window.location.pathname}?post=${post.id}${referralParams}`;
  const trustMarks = [post.isFeatured && '🔥 Featured', post.poster.verified && '✔ Verified Agent'].filter(Boolean).join(' · ');

  const formattedPrice = formatPrice(post.price);
  const shareText = `${trustMarks ? `${trustMarks} | ` : ''}Check out this listing on AgentsHQ: "${post.title}" (${formattedPrice}${post.pricePeriod || ''}) in ${post.location}`;

  const handleCopy = async () => {
    if (await copyText(shareUrl)) {
      onShared?.('copied link');
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } else {
      // Couldn't copy (e.g. blocked by the browser): let them copy it by hand.
      window.prompt('Copy this link:', shareUrl);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `AgentsHQ | ${post.title}`,
          text: shareText,
          url: shareUrl,
        });
        onShared?.('your device share menu');
      } catch {
        // User cancelled or share failed
      }
    } else {
      handleCopy();
    }
  };

  const socialShares = [
    {
      name: 'WhatsApp',
      color: 'bg-emerald-500 text-white hover:bg-emerald-600',
      url: `https://wa.me/?text=${encodeURIComponent(`${shareText} - ${shareUrl}`)}`,
      icon: (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M12.004 2C6.486 2 2 6.486 2 12c0 1.846.505 3.578 1.382 5.064L2.05 21.95l5.034-1.32A9.956 9.956 0 0012.004 22C17.523 22 22 17.514 22 12s-4.477-10-9.996-10zm0 18.067c-1.62 0-3.13-.483-4.407-1.314l-.316-.206-3.272.858.873-3.19-.206-.327A8.065 8.065 0 013.937 12c0-4.448 3.619-8.067 8.067-8.067 4.448 0 8.067 3.619 8.067 8.067 0 4.448-3.619 8.067-8.067 8.067z" />
        </svg>
      ),
    },
    {
      name: 'X (Twitter)',
      color: 'bg-black text-white hover:bg-zinc-800',
      url: `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
      icon: (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    {
      name: 'Facebook',
      color: 'bg-blue-600 text-white hover:bg-blue-700',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      icon: (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
    },
    {
      name: 'Email',
      color: 'bg-slate-700 text-white hover:bg-slate-800',
      url: `mailto:?subject=${encodeURIComponent(`Listing on AgentsHQ: ${post.title}`)}&body=${encodeURIComponent(`${shareText}\n\nView details: ${shareUrl}`)}`,
      icon: (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
        </svg>
      ),
    },
  ];

  return (
    <div 
      id="share-modal-backdrop"
      className={`fixed inset-0 ${zIndex} flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-slate-950/60 backdrop-blur-sm overflow-y-auto transition-opacity animate-in fade-in duration-150`}
      onClick={onClose}
    >
      <div 
        id="share-dialog"
        className="w-full sm:max-w-md max-h-[88dvh] sm:max-h-[80vh] detail-sheet rounded-t-[30px] sm:rounded-[30px] overflow-hidden flex flex-col mt-auto sm:my-auto animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-4 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Fixed & Always Visible */}
        <div className="px-4 py-3.5 sm:px-5 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-brand-500/10 text-brand-600 shrink-0 flex items-center justify-center">
              <Share2 className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold tracking-[-0.02em] text-[16px] sm:text-[17px] text-slate-900 truncate">Share listing</h3>
              <p className="text-[11px] text-slate-500 truncate">Share link with clients or friends</p>
            </div>
          </div>
          <button
            id="btn-close-share-modal"
            type="button"
            onClick={onClose}
            className="hdr-icon w-10 h-10 rounded-full bg-white ring-1 ring-slate-900/[0.07] text-slate-600 hover:text-slate-900 hover:rotate-90 flex items-center justify-center transition-all duration-500 cursor-pointer shrink-0 ml-2"
            aria-label="Close share dialog"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="p-3.5 sm:p-4 overflow-y-auto space-y-3 flex-1 overscroll-contain">
          {/* Post Preview Snippet */}
          <div className="p-2.5 sm:p-3 bg-slate-50 rounded-2xl border border-slate-200/80 flex space-x-2.5 items-center">
            <img
              src={post.images[0]}
              alt={post.title}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-xl object-cover shrink-0 border border-slate-200"
            />
            <div className="flex-1 min-w-0">
              <span className="inline-block text-[9px] font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-1.5 py-0.2 rounded mb-0.5 border border-brand-100">
                {post.badge || categoryName(post)}
              </span>
              <h4 className="font-bold text-xs text-slate-900 truncate leading-tight">
                {post.title}
              </h4>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <span className="font-black text-slate-900 text-xs">{formattedPrice}</span>
                <span className="text-[11px] text-slate-500">{post.pricePeriod}</span>
                <span className="text-[11px] text-slate-400">•</span>
                <span className="text-[11px] text-slate-500 truncate">📍 {post.neighborhood}</span>
              </div>
            </div>
          </div>

          {isAffiliateLink && walletState === 'checking' && (
            <div className="flex items-center justify-center gap-2 py-6 text-xs font-bold text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Checking your payout wallet…
            </div>
          )}

          {isAffiliateLink && walletState === 'missing' && !acknowledged && (
            <div id="affiliate-wallet-warning" className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-black text-amber-900">Add your Hive account first</p>
                  <p className="text-xs text-amber-900/90 mt-1 leading-relaxed">
                    This is your affiliate link. Commissions are paid <strong>automatically</strong> to your Hive wallet when a
                    buyer you referred pays and AgentsHQ releases the sale. You must first add your Hive wallet (username) in{' '}
                    <strong>Wallet</strong> for auto payments, <strong>else the commission will be lost.</strong>
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  id="btn-add-hive-for-commission"
                  type="button"
                  onClick={() => {
                    onClose();
                    window.dispatchEvent(new CustomEvent('agentshq-open-wallet'));
                  }}
                  className="w-full sm:flex-1 shrink-0 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
                >
                  <Wallet className="w-4 h-4" /> Add Hive account
                </button>
                <button
                  id="btn-share-without-wallet"
                  type="button"
                  onClick={() => setAcknowledged(true)}
                  className="w-full sm:flex-1 shrink-0 h-10 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer"
                >
                  I understand, show the link
                </button>
              </div>
            </div>
          )}

          {isAffiliateLink && walletState === 'ready' && (
            <p className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Your affiliate link. If someone buys through it, your commission is sent automatically to your Hive wallet.
            </p>
          )}

          {!gateLink && (<>
          {/* Link Copy Box */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Direct Product Link
            </label>
            <div className="flex items-center space-x-1.5">
              <input
                id="input-share-link"
                type="text"
                readOnly
                value={shareUrl}
                className="w-full text-xs font-mono bg-slate-100/90 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-700 focus:outline-none select-all truncate"
              />
              <button
                id="btn-copy-share-link"
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center space-x-1 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer ${
                  copied 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-brand-600 hover:bg-brand-700 active:scale-95 text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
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
            {copied && (
              <p className="text-[10px] text-emerald-600 font-bold mt-1 flex items-center space-x-1 animate-in fade-in">
                <span>✓ Link copied! Share anywhere to direct buyers straight to this item.</span>
              </p>
            )}
          </div>

          {/* Social Platform Share Icons */}
          <div>
            <span className="block text-[11px] font-semibold text-slate-500 mb-1.5">
              Share directly to:
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {socialShares.map((platform) => (
                <a
                  key={platform.name}
                  id={`btn-share-${platform.name.toLowerCase().replace(/[^a-z]/g, '')}`}
                  href={platform.url}
                  onClick={() => onShared?.(platform.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center p-1.5 sm:p-2 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-slate-50 transition-all text-center"
                >
                  <div className={`p-1.5 rounded-lg mb-1 ${platform.color} shadow-2xs`}>
                    {platform.icon}
                  </div>
                  <span className="text-[10px] font-medium text-slate-700 truncate w-full">
                    {platform.name}
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* Native Share button for Mobile devices */}
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              id="btn-native-mobile-share"
              type="button"
              onClick={handleNativeShare}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-brand-600" />
              <span>More Share Options...</span>
            </button>
          )}
          </>)}
        </div>

        {/* Footer - Fixed & Always Visible */}
        <div className="px-4 py-2.5 sm:px-5 sm:py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
          <span className="text-[10px] sm:text-[11px] text-slate-500 truncate">
            AgentsHQ Direct Share
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
