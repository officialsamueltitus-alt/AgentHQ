import React from 'react';
import { 
  X as CloseIcon, 
  MessageCircle, 
  ExternalLink, 
  Phone, 
  Mail, 
  CheckCircle, 
  Share2,
  Copy,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { copyText } from '../lib/clipboard';
import { PosterProfile } from '../types';

interface ContactMeModalProps {
  poster: PosterProfile;
  isOpen: boolean;
  onClose: () => void;
  postTitle?: string;
  zIndex?: string;
}

export const ContactMeModal: React.FC<ContactMeModalProps> = ({
  poster,
  isOpen,
  onClose,
  postTitle,
  zIndex = 'z-[75]',
}) => {
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    copyText(text).then((ok) => {
      if (!ok) return;
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    });
  };

  // Only allow genuine https/http links through; anything else (e.g. "javascript:…") is
  // treated as a handle and placed inside the platform's own address.
  const safeUrl = (value: string) => {
    try {
      const u = new URL(value.trim());
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
    } catch {
      return null;
    }
  };

  // Helper to format clean redirect links
  const getSocialLink = (platform: string, value: string) => {
    const clean = encodeURIComponent(value.replace(/^@/, '').trim());
    switch (platform) {
      case 'whatsapp': {
        const numOnly = value.replace(/[^0-9]/g, '');
        const greeting = postTitle 
          ? encodeURIComponent(`Hi ${poster.name}, I saw your listing "${postTitle}" on AgentsHQ and I'm interested!`)
          : encodeURIComponent(`Hi ${poster.name}, I found your profile on AgentsHQ!`);
        return `https://wa.me/${numOnly}?text=${greeting}`;
      }
      case 'facebook':
        return safeUrl(value) || `https://facebook.com/${clean}`;
      case 'x':
        return safeUrl(value) || `https://x.com/${clean}`;
      case 'linkedin':
        return safeUrl(value) || `https://linkedin.com/in/${clean}`;
      case 'tiktok':
        return safeUrl(value) || `https://tiktok.com/@${clean}`;
      case 'phone':
        return `tel:${value.replace(/[^0-9+]/g, '')}`;
      case 'email':
        return `mailto:${encodeURIComponent(value.trim())}?subject=${encodeURIComponent(postTitle ? `AgentsHQ Inquiry: ${postTitle}` : 'AgentsHQ Inquiry')}`;
      default:
        return safeUrl(value) || '#';
    }
  };

  const socialsList = [
    {
      key: 'whatsapp',
      name: 'WhatsApp',
      handle: poster.socials.whatsapp,
      color: 'bg-emerald-500 text-white hover:bg-emerald-600',
      border: 'border-emerald-200 bg-emerald-50/70',
      badgeColor: 'text-emerald-700 bg-emerald-100',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.1-.476-.15-.677.15-.2.3-.777.978-.952 1.179-.176.2-.351.226-.652.075-.3-.15-1.268-.468-2.416-1.492-.893-.798-1.496-1.783-1.672-2.084-.175-.301-.019-.464.132-.614.135-.135.301-.351.452-.527.15-.176.201-.301.301-.502.1-.2.05-.376-.025-.527-.075-.15-.677-1.632-.928-2.235-.245-.588-.495-.508-.677-.518l-.578-.01c-.201 0-.526.075-.802.376-.276.301-1.053 1.028-1.053 2.508 0 1.48 1.079 2.909 1.229 3.11 1.504 2.015 3.328 3.308 5.756 4.354 2.428 1.046 2.428.697 2.879.652.451-.045 1.454-.594 1.66-1.169.206-.575.206-1.068.145-1.169-.06-.1-.235-.15-.536-.3z" />
          <path d="M12.004 2C6.486 2 2 6.486 2 12c0 1.846.505 3.578 1.382 5.064L2.05 21.95l5.034-1.32A9.956 9.956 0 0012.004 22C17.523 22 22 17.514 22 12s-4.477-10-9.996-10zm0 18.067c-1.62 0-3.13-.483-4.407-1.314l-.316-.206-3.272.858.873-3.19-.206-.327A8.065 8.065 0 013.937 12c0-4.448 3.619-8.067 8.067-8.067 4.448 0 8.067 3.619 8.067 8.067 0 4.448-3.619 8.067-8.067 8.067z" />
        </svg>
      ),
      description: 'Instant chat & quotes',
    },
    {
      key: 'facebook',
      name: 'Facebook',
      handle: poster.socials.facebook,
      color: 'bg-blue-600 text-white hover:bg-blue-700',
      border: 'border-blue-200 bg-blue-50/70',
      badgeColor: 'text-blue-700 bg-blue-100',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
        </svg>
      ),
      description: 'Official Page / Profile',
    },
    {
      key: 'x',
      name: 'X (Twitter)',
      handle: poster.socials.x,
      color: 'bg-black text-white hover:bg-zinc-800',
      border: 'border-zinc-300 bg-zinc-50',
      badgeColor: 'text-zinc-900 bg-zinc-200',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
      description: 'Posts & Updates',
    },
    {
      key: 'linkedin',
      name: 'LinkedIn',
      handle: poster.socials.linkedin,
      color: 'bg-[#0A66C2] text-white hover:bg-[#004182]',
      border: 'border-sky-200 bg-sky-50/70',
      badgeColor: 'text-[#0A66C2] bg-sky-100',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      ),
      description: 'Professional Verification',
    },
    {
      key: 'tiktok',
      name: 'TikTok',
      handle: poster.socials.tiktok,
      color: 'bg-zinc-900 text-white hover:bg-black',
      border: 'border-pink-200 bg-gradient-to-r from-cyan-50/50 to-rose-50/50',
      badgeColor: 'text-rose-600 bg-rose-50',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.9 2.9 0 0 1-2.9-2.89 2.89 2.89 0 0 1 2.9-2.89c.34 0 .66.06.97.16v-3.5a6.38 6.38 0 0 0-.97-.08 6.34 6.34 0 0 0-6.34 6.31 6.35 6.35 0 0 0 6.34 6.35 6.35 6.35 0 0 0 6.33-6.35V8.87a8.28 8.28 0 0 0 4.84 1.54V6.96a4.85 4.85 0 0 1-1.07-.27z" />
        </svg>
      ),
      description: 'Work Clips & Showcase',
    },
  ].filter((item) => Boolean(item.handle));

  return (
    <div 
      id="contact-me-modal-backdrop"
      className={`fixed inset-0 ${zIndex} flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200`}
      onClick={onClose}
    >
      <div 
        id="contact-me-sheet"
        className="w-full sm:max-w-md max-h-[88dvh] detail-sheet rounded-t-[30px] sm:rounded-[30px] overflow-hidden flex flex-col mt-auto sm:my-auto animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-4 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative p-5 pb-4 border-b border-[var(--hairline)]">
          <button
            id="btn-close-contact-modal"
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 hdr-icon w-10 h-10 rounded-full bg-white ring-1 ring-slate-900/[0.07] text-slate-600 hover:text-slate-900 hover:rotate-90 flex items-center justify-center transition-all duration-500 cursor-pointer shrink-0"
          >
            <CloseIcon className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-3.5">
            <div className="relative">
              <img
                src={poster.avatar}
                alt={poster.name}
                className="w-13 h-13 rounded-full object-cover ring-2 ring-brand-500/30 shadow-sm"
              />
              {poster.verified && (
                <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-xs">
                  <CheckCircle className="w-4 h-4 text-brand-600 fill-brand-600 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 pr-6">
              <div className="flex items-center space-x-1.5">
                <h3 className="font-bold text-lg text-slate-900 truncate">
                  {poster.name}
                </h3>
              </div>
              <p className="text-xs text-slate-600 line-clamp-1">{poster.headline}</p>
              <div className="flex items-center space-x-2 mt-0.5 text-xs font-medium text-slate-500">
                {poster.location && (
                  <>
                    <span>📍 {poster.location}</span>
                    <span>•</span>
                  </>
                )}
                <span className="text-amber-600 font-semibold">★ {poster.rating.toFixed(1)}</span>
                <span>({poster.reviewCount})</span>
              </div>
            </div>
          </div>

          <div className="mt-4 px-3 py-2 glass-panel-subtle rounded-xl border border-brand-200/50 flex items-center justify-between shadow-2xs">
            <div className="text-xs text-brand-900">
              <span className="font-bold text-brand-600 uppercase tracking-wide text-[11px] block">Contact Channels</span>
              Click any channel below to directly redirect and connect with {poster.name.split(' ')[0]}.
            </div>
            <MessageCircle className="w-5 h-5 text-brand-600 shrink-0 ml-2" />
          </div>
        </div>

        {/* Socials List */}
        <div className="p-5 overflow-y-auto space-y-2.5 max-h-[50dvh]">
          {socialsList.length === 0 ? (
            <div className="text-center py-6 text-slate-400 text-sm">
              No social handles configured yet.
            </div>
          ) : (
            socialsList.map((item) => {
              const redirectUrl = getSocialLink(item.key, item.handle!);
              const isCopied = copiedKey === item.key;

              return (
                <div
                  key={item.key}
                  id={`social-item-${item.key}`}
                  className="group relative flex items-center justify-between p-3 rounded-2xl glass-card border border-white/70 hover:border-brand-400/50 hover:shadow-md transition-all duration-200"
                >
                  <a
                    href={redirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-3 flex-1 min-w-0 pr-2"
                  >
                    <div className={`p-2 rounded-xl shrink-0 ${item.color} shadow-xs`}>
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-sm text-slate-900 group-hover:text-brand-600 transition-colors">
                          {item.name}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${item.badgeColor}`}>
                          Direct Link
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono truncate mt-0.5">
                        {item.handle}
                      </p>
                    </div>
                  </a>

                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      type="button"
                      id={`btn-copy-${item.key}`}
                      onClick={(e) => copyToClipboard(item.handle!, item.key, e)}
                      title="Copy handle"
                      className="p-2 text-slate-600 hover:text-slate-900 rounded-lg glass-button transition-colors cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <a
                      href={redirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center p-2 rounded-lg glass-button-primary text-white shadow-xs transition-colors cursor-pointer"
                      title={`Open ${item.name}`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              );
            })
          )}

          {/* Quick Call & Email Options if available */}
          {(poster.socials.phone || poster.socials.email) && (
            <div className="pt-2 border-t border-white/50 grid grid-cols-2 gap-2">
              {poster.socials.phone && (
                <a
                  id="btn-quick-call"
                  href={`tel:${poster.socials.phone.replace(/[^0-9+]/g, '')}`}
                  className="flex items-center justify-center space-x-2 p-2.5 rounded-xl glass-button text-slate-800 text-xs font-semibold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-brand-600" />
                  <span>Call Direct</span>
                </a>
              )}
              {poster.socials.email && (
                <a
                  id="btn-quick-email"
                  href={getSocialLink('email', poster.socials.email)}
                  className="flex items-center justify-center space-x-2 p-2.5 rounded-xl glass-button text-slate-800 text-xs font-semibold transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-brand-600" />
                  <span>Email</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="detail-actions p-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-[var(--hairline)] flex items-center justify-between gap-3 text-[12px] text-slate-500">
          <span className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-600 shrink-0" />
            <span className="truncate">Pay through AgentsHQ escrow, never directly.</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-ink shrink-0 h-10 px-5 rounded-full text-[13px] font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
