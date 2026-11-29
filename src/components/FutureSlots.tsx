/**
 * Architecture “slots” for future features.
 *
 * DELIVERY_SLOT:
 *   When volume grows, enable same-day / next-day courier partnership.
 *   Do NOT build full logistics in v1. Flip DELIVERY_ENABLED and wire a
 *   courier API adapter behind Checkout fulfillment.
 *
 * STRIPE_SLOT:
 *   Future Stripe / card / PayPal checkout without PCI surface in v1.
 *   Keep Venmo/Zelle/WeChat as primary; when ready, add a PaymentElement
 *   behind CARD_PAYMENTS_ENABLED.
 */

"use client";

// Feature flags — leave false until real integrations exist.
const DELIVERY_ENABLED = false;
const CARD_PAYMENTS_ENABLED = false;

export function FutureSlots() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-16">
      <h2 className="font-display text-2xl text-[var(--cocoa)] md:text-3xl">
        <span className="font-zh">即将推出</span>
        <span className="ml-3 text-base font-normal text-[var(--cocoa-soft)]/70">
          Coming later
        </span>
      </h2>
      <p className="mt-2 max-w-xl text-sm text-[var(--cocoa-soft)]">
        目前专注预约自取与 Venmo / Zelle 付款。配送与卡支付会在准备好后开通。
        <span className="mt-1 block opacity-80">
          Pickup-first for now. Courier delivery and card checkout will open
          when we are ready.
        </span>
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div
          className={`border border-[var(--line)] bg-white/30 p-5 ${
            DELIVERY_ENABLED ? "" : "slot-disabled"
          }`}
        >
          <p className="font-zh text-[var(--cocoa)]">当日 / 次日快递配送</p>
          <p className="text-sm text-[var(--cocoa-soft)]">
            Same-day / next-day courier delivery
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--cocoa-soft)]/70">
            {/* DELIVERY_SLOT */}
            大波士顿自取为主；快递合作接口已预留，尚未开通。
          </p>
        </div>

        <div
          className={`border border-[var(--line)] bg-white/30 p-5 ${
            CARD_PAYMENTS_ENABLED ? "" : "slot-disabled"
          }`}
        >
          <p className="font-zh text-[var(--cocoa)]">信用卡 / Stripe / PayPal</p>
          <p className="text-sm text-[var(--cocoa-soft)]">
            Card · Stripe · PayPal checkout
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--cocoa-soft)]/70">
            {/* STRIPE_SLOT */}
            现阶段使用 Venmo / Zelle / 微信；卡支付接口已预留。
          </p>
        </div>
      </div>
    </section>
  );
}

export { DELIVERY_ENABLED, CARD_PAYMENTS_ENABLED };
