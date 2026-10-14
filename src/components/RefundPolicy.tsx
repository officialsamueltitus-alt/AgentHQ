import React from 'react';
import { ShieldCheck, Clock, Undo2, Ban, MessageCircle, Wallet } from 'lucide-react';

// The AgentsHQ refund policy. It describes how the Hive escrow actually behaves (see the
// backend escrow engine): paid orders are held, only AgentsHQ admins can refund or release,
// refunds go back to the paying wallet in full and carry no platform fee.

const Block: React.FC<{ n: string; title: string; Icon: typeof ShieldCheck; children: React.ReactNode }> = ({ n, title, Icon, children }) => (
  <section data-reveal className="relative rounded-[22px] bg-white/80 border border-[var(--hairline)] p-5 sm:p-6">
    <div className="flex items-start gap-3.5">
      <span className="w-10 h-10 rounded-2xl bg-[#1f3d2c] text-[#c8f07e] flex items-center justify-center shrink-0">
        <Icon className="w-[18px] h-[18px]" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-brand-600">{n}</p>
        <h2 className="text-base sm:text-lg font-black text-[var(--ink)] tracking-tight leading-snug">{title}</h2>
        <div className="mt-2 space-y-2 text-[13.5px] text-slate-600 leading-relaxed">{children}</div>
      </div>
    </div>
  </section>
);

export const RefundContent: React.FC = () => (
  <div className="space-y-4">
    <div className="rounded-[22px] bg-[#1f3d2c] text-white p-5 sm:p-6">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#c8f07e]">In short</p>
      <ul className="mt-2.5 space-y-1.5 text-[13.5px] leading-relaxed text-white/85">
        <li>• Crypto payments made through AgentsHQ checkout are held in escrow, not paid to the seller straight away.</li>
        <li>• If your order doesn't arrive or isn't as described, open a dispute before you confirm delivery.</li>
        <li>• Approved refunds are paid in full, in the same token, to the Hive account you paid from. No fee is taken.</li>
      </ul>
    </div>

    <Block n="01" title="What this policy covers" Icon={ShieldCheck}>
      <p>
        This policy covers payments made through AgentsHQ escrow checkout (HBD or HIVE on the Hive blockchain) and paid AgentsHQ
        features such as the Verified tick and Featured Boost.
      </p>
      <p>
        Deals you agree and pay for outside AgentsHQ checkout, such as cash, bank transfer or sending crypto directly to a seller,
        are between you and the seller. AgentsHQ can't hold, recover or refund those payments. Always pay through the AgentsHQ
        checkout to stay protected.
      </p>
    </Block>

    <Block n="02" title="How escrow protects your payment" Icon={Wallet}>
      <p>
        When you pay, the money goes to the AgentsHQ escrow account and is <strong>held</strong>. The seller is only paid after you
        confirm you received what you ordered, or after an AgentsHQ admin reviews the order. Neither the buyer nor the seller can move
        held funds. Only AgentsHQ can release or refund them, and every action is logged.
      </p>
    </Block>

    <Block n="03" title="When you can get a refund" Icon={Undo2}>
      <p>You can ask for a full refund of an escrow payment when:</p>
      <ul className="list-disc pl-5 space-y-1">
        <li>the seller didn't deliver the item or service, or didn't hand over access to the property;</li>
        <li>what you got is materially different from the listing (wrong item, fake, damaged, or not as described);</li>
        <li>the seller cancels, can't fulfil the order, or their account is suspended for fraud;</li>
        <li>you were charged twice or paid the wrong order by mistake.</li>
      </ul>
      <p>
        Refunds are generally not given for a change of mind once the seller has delivered as described, or after you confirm
        delivery. Once you confirm, the funds can be released to the seller.
      </p>
    </Block>

    <Block n="04" title="How to request one" Icon={MessageCircle}>
      <ol className="list-decimal pl-5 space-y-1">
        <li>
          Open <strong>Wallet → Escrow orders</strong>, find the order and tap <strong>Report a problem / open dispute</strong>. Do this before you confirm
          delivery.
        </li>
        <li>Explain what went wrong and add photos, chats or other evidence. The seller can reply in the same thread.</li>
        <li>An AgentsHQ admin reviews both sides and decides whether to refund you or release the payment to the seller.</li>
      </ol>
      <p>
        You can also email <a href="mailto:agenthq.support@gmail.com" className="font-bold text-[var(--ink)] underline underline-offset-2">agenthq.support@gmail.com</a> with your order ID.
      </p>
    </Block>

    <Block n="05" title="Timing and how refunds are paid" Icon={Clock}>
      <ul className="list-disc pl-5 space-y-1">
        <li>Approved refunds are sent in the same token you paid (HBD or HIVE) to the Hive account the payment came from.</li>
        <li>
          You get back the full amount you paid. The $1 platform fee is only charged on completed sales, never on refunds, and Hive
          transfers carry no network fee.
        </li>
        <li>
          Hive transfers arrive within seconds of being approved. We aim to review disputes within 3 business days. Complex cases
          can take longer, and we'll keep you updated in the order thread and by email.
        </li>
        <li>
          A payment quote is valid for 20 minutes. If an unpaid order expires, nothing is charged and there's nothing to refund.
          Don't send payment for an expired or cancelled order.
        </li>
      </ul>
    </Block>

    <Block n="06" title="Verified tick, Featured Boost and other paid features" Icon={Ban}>
      <p>
        Subscriptions and boosts are paid through Paystack and start as soon as payment succeeds. You can cancel a subscription
        at any time to stop it renewing. We don't give partial refunds for time already used, unless the law requires it.
      </p>
      <p>
        If you were charged twice, charged in error, or the feature never activated, contact us within 14 days and we'll refund the
        charge to your original payment method.
      </p>
    </Block>

    <p className="text-[12px] text-slate-500 px-1">
      AgentsHQ may refuse or reverse refunds that come from fraud or abuse of the dispute process. This policy works together with
      our <a href="/terms" className="font-bold underline underline-offset-2">Terms of Service</a>. Questions? Email
      agenthq.support@gmail.com or message us on X at @_agentshq.
    </p>
  </div>
);
