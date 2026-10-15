import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, FileText, ShieldCheck, Undo2 } from 'lucide-react';
import { useBodyScrollLock } from '../lib/scrollLock';
import { RefundContent } from './RefundPolicy';

export type LegalType = 'terms' | 'privacy' | 'refund';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: LegalType;
  zIndex?: string;
}

const INFO: Record<LegalType, { title: string; updated: string; Icon: typeof FileText; href: string }> = {
  terms: { title: 'Terms of Service', updated: 'September 2026', Icon: FileText, href: '/terms' },
  privacy: { title: 'Privacy Policy', updated: 'September 2026', Icon: ShieldCheck, href: '/privacy-policy' },
  refund: { title: 'Refund Policy', updated: 'October 2026', Icon: Undo2, href: '/refund-policy' },
};

// Opens any policy anywhere on the site (dispatched by links; see LegalHost).
export const openLegal = (type: LegalType) => window.dispatchEvent(new CustomEvent('agentshq-open-legal', { detail: type }));

// Rendered into <body> (a portal) above everything else, so no parent layout, animation or
// stacking order can hide or clip it.
export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, onClose, type }) => {
  if (!isOpen) return null;
  return <LegalSheet type={type} onClose={onClose} />;
};

const LegalSheet: React.FC<{ type: LegalType; onClose: () => void }> = ({ type, onClose }) => {
  useBodyScrollLock(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const info = INFO[type] || INFO.terms;

  return createPortal(
    <div
      id="legal-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 p-5 sm:p-6 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shrink-0" style={{ background: 'var(--brand-grad)' }}>
              <info.Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="legal-modal-title" className="text-lg font-black text-slate-900 leading-tight">
                {info.title}
              </h3>
              <p className="text-[11px] text-slate-400">Last updated: {info.updated}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-slate-700 leading-relaxed overscroll-contain">
          {type === 'terms' ? <TermsContent /> : type === 'privacy' ? <PrivacyContent /> : <RefundContent />}
        </div>

        <div className="p-4 sm:p-5 border-t border-slate-100 shrink-0 flex gap-2">
          <a href={info.href} target="_blank" rel="noopener noreferrer" data-legal-page className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold text-center">
            Open full page
          </a>
          <button type="button" onClick={onClose} className="flex-1 py-2.5 px-4 rounded-xl glass-button-primary text-white text-xs font-black cursor-pointer">
            I understand, close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

// Shows a policy whenever any link to /terms, /privacy-policy or /refund-policy is clicked
// (footers, side menu, checkout, sign-up…) and whenever openLegal() is called.
export const LegalHost: React.FC = () => {
  const [type, setType] = React.useState<LegalType | null>(null);
  useEffect(() => {
    const onOpen = (e: Event) => setType((e as CustomEvent<LegalType>).detail || 'terms');
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.hasAttribute('data-legal-page')) return;
      let url: URL;
      try {
        url = new URL(a.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      const path = url.pathname.replace(/\/+$/, '');
      const t: LegalType | null = path === '/terms' ? 'terms' : path === '/privacy-policy' ? 'privacy' : path === '/refund-policy' ? 'refund' : null;
      if (!t) return;
      e.preventDefault();
      setType(t);
    };
    window.addEventListener('agentshq-open-legal', onOpen);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('agentshq-open-legal', onOpen);
      document.removeEventListener('click', onClick);
    };
  }, []);
  return type ? <LegalSheet type={type} onClose={() => setType(null)} /> : null;
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div>
    <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">{title}</h4>
    <div className="space-y-1.5 text-[13px]">{children}</div>
  </div>
);

export const TermsContent: React.FC = () => (
  <>
    <p>
      Welcome to AgentsHQ. By creating an account, publishing a listing, or otherwise using the platform,
      you agree to the terms below. If you don't agree, please don't use AgentsHQ.
    </p>

    <Section title="1. What AgentsHQ Is">
      <p>
        AgentsHQ is a marketplace that lets users list and discover shops, apartments, services (like
        barbers and local providers), vehicles, and other listings. AgentsHQ is a listings and discovery
        platform — it is not a party to any transaction, rental agreement, or service arrangement between
        users.
      </p>
    </Section>

    <Section title="2. Your Account & Listings">
      <p>
        You're responsible for the accuracy of your profile and every listing you publish, including
        pricing, descriptions, images, and availability. You may not post fraudulent, misleading, illegal,
        or infringing content. You can delete your own listings at any time from your profile.
      </p>
    </Section>

    <Section title="3. Transactions Between Users">
      <p>
        Deals, payments for goods/services listed, viewings, bookings, and any agreements reached through
        Contact or Buy/Book actions happen directly between users. AgentsHQ does not guarantee the identity,
        conduct, or reliability of any user, and is not responsible for disputes, non-delivery, or the
        quality of goods and services exchanged off-platform.
      </p>
      <p>
        Payments made through AgentsHQ escrow checkout are held until delivery is confirmed and can be refunded through a
        dispute. See our <a href="/refund-policy" className="font-bold underline underline-offset-2">Refund Policy</a>.
      </p>
    </Section>

    <Section title="4. Verified Tick & Paid Subscriptions">
      <p>
        The Verified Credibility Tick is a paid subscription (billed monthly or yearly) processed securely
        through Paystack. Activating it does not constitute an endorsement or background check by AgentsHQ
        — it indicates the subscription is active. Subscriptions can be cancelled at any time from your
        profile settings; no partial refunds are issued for unused time unless required by law.
      </p>
    </Section>

    <Section title="5. Affiliate & Referral Program">
      <p>
        Referral codes and affiliate commissions are tracked based on platform activity attributed to your
        account. AgentsHQ may adjust commission structures, referral rules, or reverse credits obtained
        through fraudulent activity at its discretion.
      </p>
    </Section>

    <Section title="6. Prohibited Conduct">
      <p>
        No scams, counterfeit goods, illegal services, harassment, spam, or circumventing platform fees
        through misrepresented listings. Accounts found to be doing so may be suspended or removed without
        notice.
      </p>
    </Section>

    <Section title="7. Limitation of Liability">
      <p>
        AgentsHQ is provided "as is." To the fullest extent permitted by law, AgentsHQ is not liable for
        indirect, incidental, or consequential damages arising from your use of the platform or your
        dealings with other users.
      </p>
    </Section>

    <Section title="8. Changes to These Terms">
      <p>
        We may update these Terms occasionally. Continued use of AgentsHQ after changes are posted means
        you accept the revised Terms.
      </p>
    </Section>

    <p className="text-[12px] text-slate-500 pt-1">
      Questions about these Terms? Contact us at agenthq.support@gmail.com or on X at @_agentshq (x.com/_agentshq).
    </p>
  </>
);

export const PrivacyContent: React.FC = () => (
  <>
    <p>
      This Privacy Policy explains what information AgentsHQ collects, how it's used, and the choices you
      have.
    </p>

    <Section title="1. Information We Collect">
      <p>
        Account details you provide (name, handle, phone, email, WhatsApp, social links), listing content
        (titles, descriptions, prices, images, location), profile activity (ratings, reviews, referral
        codes, verification status), and basic usage data needed to run the app (such as your notification
        and liked-posts activity, stored locally in your browser).
      </p>
    </Section>

    <Section title="2. How We Use Information">
      <p>
        To operate your account and listings, display your public profile and reviews to other users,
        process Verified Tick subscription payments, track referral/affiliate credit, and improve the
        platform's features and reliability.
      </p>
    </Section>

    <Section title="3. Payment Information">
      <p>
        Card and payment details for the Verified Tick subscription are collected and processed directly
        by Paystack, our payment processor — AgentsHQ never receives or stores your full card number. We
        only receive confirmation that a payment succeeded, plus the email you provided for your receipt.
        See Paystack's own privacy policy for how they handle payment data.
      </p>
    </Section>

    <Section title="4. What's Public">
      <p>
        Your profile name, handle, avatar, headline, rating, verification badge, and any listings you
        publish are visible to other users and, where you choose to share a listing link, to anyone with
        that link. Contact details you add (WhatsApp, phone, email) are shown to users who tap "Contact
        Me" so they can reach you.
      </p>
    </Section>

    <Section title="5. Data Storage">
      <p>
        Some data — such as your session preferences, liked posts, and notifications — is stored locally
        in your browser. Account and listing data is stored to operate the marketplace. We retain data for
        as long as your account is active, or as needed to comply with legal obligations.
      </p>
    </Section>

    <Section title="6. Your Choices">
      <p>
        You can edit your profile details, delete your own listings, and cancel your Verified Tick
        subscription at any time from your profile. To request deletion of your account and associated
        data, contact us using the details below.
      </p>
    </Section>

    <Section title="7. Third Parties">
      <p>
        We share information with service providers only as needed to run AgentsHQ — currently, Paystack
        for payment processing. We do not sell your personal information to advertisers or data brokers.
      </p>
    </Section>

    <Section title="8. Changes to This Policy">
      <p>
        We may update this Privacy Policy from time to time. Material changes will be reflected by
        updating the "Last updated" date above.
      </p>
    </Section>

    <p className="text-[12px] text-slate-500 pt-1">
      Questions about your data? Contact us at agenthq.support@gmail.com or on X at @_agentshq (x.com/_agentshq).
    </p>
  </>
);
