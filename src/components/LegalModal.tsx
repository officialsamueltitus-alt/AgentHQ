import React from 'react';
import { X, FileText, ShieldCheck } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'terms' | 'privacy';
  zIndex?: string;
}

const LAST_UPDATED = 'September 2026';

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, onClose, type, zIndex = 'z-[75]' }) => {
  if (!isOpen) return null;

  const isTerms = type === 'terms';

  return (
    <div
      className={`fixed inset-0 ${zIndex} flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl glass-panel rounded-3xl shadow-2xl border border-white/70 overflow-hidden my-auto max-h-[92dvh] flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              {isTerms ? <FileText className="w-4.5 h-4.5" /> : <ShieldCheck className="w-4.5 h-4.5" />}
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 leading-tight">
                {isTerms ? 'Terms of Service' : 'Privacy Policy'}
              </h3>
              <p className="text-[11px] text-slate-400">Last updated: {LAST_UPDATED}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-slate-700 leading-relaxed overscroll-contain">
          {isTerms ? <TermsContent /> : <PrivacyContent />}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-colors cursor-pointer"
          >
            I Understand, Close
          </button>
        </div>
      </div>
    </div>
  );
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
