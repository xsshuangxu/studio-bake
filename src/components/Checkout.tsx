"use client";

import { useEffect, useMemo, useState } from "react";
import { products, priceOf } from "@/content/products";
import { site } from "@/content/site";
import {
  buildMailtoHref,
  buildSmsHref,
  formatOrderSummary,
  formatPickupDate,
  isPlaceholderHandle,
  makeOrderId,
  postOrderWebhook,
  saveOrder,
  updateOrderStatus,
  upcomingPickupDates,
} from "@/lib/orders";
import type { Order } from "@/lib/types";
import { useCart } from "./CartProvider";
import { CARD_PAYMENTS_ENABLED, DELIVERY_ENABLED } from "./FutureSlots";

type Step = "cart" | "pickup" | "contact" | "confirm";

const MERCHANT_SESSION_KEY = "studio-bake-merchant-unlocked";

function useMerchantUnlocked(): [boolean, (pass: string) => boolean] {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(MERCHANT_SESSION_KEY) === "1") {
        setUnlocked(true);
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get("merchant") === "1" && site.merchant.unlockPassphrase) {
        // Stay locked until passphrase entered in UI
      }
    } catch {
      /* ignore */
    }
  }, []);

  function tryUnlock(pass: string): boolean {
    const expected = site.merchant.unlockPassphrase;
    if (!expected || pass !== expected) return false;
    try {
      sessionStorage.setItem(MERCHANT_SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
    setUnlocked(true);
    return true;
  }

  return [unlocked, tryUnlock];
}

export function Checkout() {
  const {
    lines,
    setQty,
    remove,
    clear,
    total,
    checkoutOpen,
    setCheckoutOpen,
  } = useCart();

  const [step, setStep] = useState<Step>("cart");
  const [pickupDate, setPickupDate] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wechat, setWechat] = useState("");
  const [note, setNote] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState<"id" | "summary" | "venmo" | "zelle" | null>(
    null,
  );
  const [paidClaimed, setPaidClaimed] = useState(false);
  const [formError, setFormError] = useState("");
  const [notifyHint, setNotifyHint] = useState("");
  const [merchantUnlocked, tryUnlock] = useMerchantUnlocked();
  const [merchantPass, setMerchantPass] = useState("");
  const [showMerchantGate, setShowMerchantGate] = useState(false);

  const dates = useMemo(() => upcomingPickupDates(4), []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("merchant") === "1" && site.merchant.unlockPassphrase) {
        setShowMerchantGate(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const lineDetails = lines
    .map((l) => {
      const p = products.find((x) => x.id === l.productId);
      if (!p) return null;
      return { ...l, product: p, lineTotal: priceOf(p) * l.quantity };
    })
    .filter(Boolean) as {
    productId: string;
    quantity: number;
    product: (typeof products)[0];
    lineTotal: number;
  }[];

  function close() {
    setCheckoutOpen(false);
    setFormError("");
    if (!order) {
      setStep("cart");
    }
  }

  function flashCopy(kind: typeof copied) {
    setCopied(kind);
    setTimeout(() => setCopied(null), 1600);
  }

  async function submitOrder() {
    if (!name.trim() || !phone.trim()) {
      setFormError("请填写姓名与手机 · Name and phone are required.");
      return;
    }
    if (!pickupDate) {
      setFormError("请选择取货日期 · Choose a pickup date.");
      setStep("pickup");
      return;
    }
    setFormError("");
    const id = makeOrderId();
    const slotLabel = `${site.pickup.weekdayEn} ${site.pickup.windowEn}`;
    const next: Order = {
      id,
      createdAt: new Date().toISOString(),
      status: "awaiting_payment",
      lines: lines.map((l) => ({ ...l })),
      pickupDate,
      pickupSlotLabel: slotLabel,
      contact: {
        name: name.trim(),
        phone: phone.trim(),
        wechat: wechat.trim() || undefined,
        note: note.trim() || undefined,
      },
      total,
    };
    saveOrder(next);
    setOrder(next);
    setPaidClaimed(false);
    setNotifyHint("");
    setStep("confirm");
    clear();
    void postOrderWebhook(next);
  }

  function copyText(text: string, kind: typeof copied) {
    void navigator.clipboard.writeText(text).then(() => flashCopy(kind));
  }

  function copyId() {
    if (!order) return;
    copyText(order.id, "id");
  }

  function copySummary() {
    if (!order) return;
    copyText(formatOrderSummary(order), "summary");
    setNotifyHint(
      "已复制订单摘要 — 请粘贴到微信发给店主。Copied — paste into WeChat to the baker.",
    );
  }

  function openMailto() {
    if (!order) return;
    const href = buildMailtoHref(order);
    if (!href) {
      setNotifyHint(
        "店主尚未配置订单邮箱（site.orders.notifyEmail）。请改用复制摘要发微信。Notify email not configured yet — copy summary for WeChat instead.",
      );
      return;
    }
    window.location.href = href;
    setNotifyHint("已打开邮件 · Email draft opened.");
  }

  function openSms() {
    if (!order) return;
    const href = buildSmsHref(order);
    if (!href) {
      setNotifyHint(
        "店主尚未配置短信号码（site.orders.notifyPhone）。SMS number not configured.",
      );
      return;
    }
    window.location.href = href;
    setNotifyHint("已打开短信 · SMS draft opened.");
  }

  function markIvePaid() {
    if (!order) return;
    setPaidClaimed(true);
  }

  function merchantMarkPaid() {
    if (!order || !merchantUnlocked) return;
    const updated = updateOrderStatus(order.id, "paid");
    if (updated) setOrder({ ...updated });
  }

  if (!checkoutOpen) return null;

  const showVenmo = !isPlaceholderHandle(site.payment.venmo);
  const showZelle = !isPlaceholderHandle(site.payment.zelle);
  const showWechatQr = Boolean(site.payment.wechatQrSrc.trim());
  const paymentConfigured = showVenmo || showZelle || showWechatQr;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-[#1c1410]/45 backdrop-blur-[2px]"
        aria-label="Close checkout"
        onClick={close}
      />
      <aside className="checkout-panel relative flex h-full w-full max-w-md flex-col bg-[var(--paper)] animate-rise">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <div>
            <p className="font-zh text-lg text-[var(--cocoa)]">下单自取</p>
            <p className="text-xs text-[var(--cocoa-soft)]/70">
              Order · scheduled pickup
            </p>
          </div>
          <button type="button" className="btn-ghost text-sm" onClick={close}>
            关闭 Close
          </button>
        </div>

        <div className="flex gap-2 border-b border-[var(--line)] px-5 py-3 text-[11px] uppercase tracking-[0.12em] text-[var(--cocoa-soft)]/60">
          {(["cart", "pickup", "contact", "confirm"] as Step[]).map((s, i) => (
            <span
              key={s}
              className={step === s ? "text-[var(--butter-deep)]" : ""}
            >
              {i + 1}.
              {s === "cart"
                ? "选购 Cart"
                : s === "pickup"
                  ? "取货 Pickup"
                  : s === "contact"
                    ? "联系 Contact"
                    : "付款 Pay"}
            </span>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {step === "cart" && (
            <div className="space-y-4">
              {lineDetails.length === 0 ? (
                <p className="font-zh text-[var(--cocoa-soft)]">
                  购物车是空的。先去菜单加点面包吧。
                  <span className="mt-1 block text-sm opacity-75">
                    Your cart is empty — browse the menu to add items.
                  </span>
                </p>
              ) : (
                lineDetails.map(({ product, quantity, lineTotal }) => (
                  <div
                    key={product.id}
                    className="flex gap-3 border-b border-[var(--line)] pb-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.image}
                      alt=""
                      className="h-16 w-16 rounded-xl object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-zh text-[var(--cocoa)]">
                        {product.nameZh}
                      </p>
                      <p className="text-xs text-[var(--cocoa-soft)]">
                        {product.nameEn}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          className="h-7 w-7 rounded-full border border-[var(--line)]"
                          onClick={() => setQty(product.id, quantity - 1)}
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          className="h-7 w-7 rounded-full border border-[var(--line)]"
                          onClick={() => setQty(product.id, quantity + 1)}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="ml-auto text-xs text-[var(--cocoa-soft)]/70"
                          onClick={() => remove(product.id)}
                        >
                          移除
                        </button>
                      </div>
                    </div>
                    <p className="font-display text-[var(--cocoa)]">
                      ${lineTotal.toFixed(0)}
                    </p>
                  </div>
                ))
              )}

              <div className="border border-[var(--line)] bg-white/40 p-4 text-sm">
                <p className="font-zh text-[var(--cocoa)]">履约方式</p>
                <p className="text-xs text-[var(--cocoa-soft)]">Fulfillment</p>
                <div className="mt-3 space-y-2">
                  <label className="flex items-center gap-2">
                    <input type="radio" checked readOnly />
                    <span>
                      预约自取 Pickup（{site.pickup.weekdayZh}{" "}
                      {site.pickup.windowZh}）
                    </span>
                  </label>
                  <label
                    className={`flex items-center gap-2 ${
                      DELIVERY_ENABLED ? "" : "slot-disabled"
                    }`}
                  >
                    <input type="radio" disabled={!DELIVERY_ENABLED} />
                    <span>
                      快递配送 Delivery
                      {!DELIVERY_ENABLED && " — 即将推出 soon"}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {step === "pickup" && (
            <div className="space-y-4">
              <p className="font-zh text-[var(--cocoa)]">
                选择取货日期
                <span className="mt-1 block text-sm font-normal text-[var(--cocoa-soft)]">
                  Choose a {site.pickup.weekdayEn} pickup ({site.pickup.windowEn})
                </span>
              </p>
              <div className="space-y-2">
                {dates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setPickupDate(d);
                      setFormError("");
                    }}
                    className={`w-full border px-4 py-3 text-left transition ${
                      pickupDate === d
                        ? "border-[var(--butter)] bg-[var(--butter)]/15"
                        : "border-[var(--line)] bg-white/40"
                    }`}
                  >
                    <span className="font-zh">{formatPickupDate(d, "zh")}</span>
                    <span className="mt-0.5 block text-xs text-[var(--cocoa-soft)]">
                      {formatPickupDate(d, "en")} · {site.pickup.windowEn}
                    </span>
                  </button>
                ))}
              </div>
              {formError && step === "pickup" && (
                <p className="text-sm text-[var(--clay)]">{formError}</p>
              )}
              <p className="text-xs leading-relaxed text-[var(--cocoa-soft)]">
                {site.pickup.locationZh}
                <br />
                {site.pickup.locationEn}
                <br />
                <span className="mt-2 inline-block text-[var(--sage)]">
                  {site.pickup.scopeZh}
                </span>
              </p>
              <p className="text-xs text-[var(--cocoa-soft)]">
                {site.pickup.leadTimeZh}
                <span className="mt-0.5 block">{site.pickup.leadTimeEn}</span>
              </p>
            </div>
          )}

          {step === "contact" && (
            <div className="space-y-4">
              <p className="font-zh text-[var(--cocoa)]">
                联系方式
                <span className="mt-1 block text-sm font-normal text-[var(--cocoa-soft)]">
                  Contact for pickup confirmation
                </span>
              </p>
              <label className="block text-sm">
                <span className="text-[var(--cocoa-soft)]">姓名 Name *</span>
                <input
                  className="input-field mt-1"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormError("");
                  }}
                  required
                  autoComplete="name"
                />
              </label>
              <label className="block text-sm">
                <span className="text-[var(--cocoa-soft)]">手机 Phone *</span>
                <input
                  className="input-field mt-1"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setFormError("");
                  }}
                  inputMode="tel"
                  autoComplete="tel"
                  required
                />
              </label>
              <label className="block text-sm">
                <span className="text-[var(--cocoa-soft)]">
                  你的微信 Your WeChat（可选 optional）
                </span>
                <input
                  className="input-field mt-1"
                  value={wechat}
                  onChange={(e) => setWechat(e.target.value)}
                  placeholder="e.g. your_wechat_id"
                />
              </label>
              <label className="block text-sm">
                <span className="text-[var(--cocoa-soft)]">备注 Note</span>
                <textarea
                  className="input-field mt-1 min-h-[80px] resize-y"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="唐人街取货 / allergies / etc."
                />
              </label>
              {formError && (
                <p className="text-sm text-[var(--clay)]">{formError}</p>
              )}
            </div>
          )}

          {step === "confirm" && order && (
            <div className="space-y-5">
              <div className="bg-[var(--cocoa)] p-5 text-[var(--flour)]">
                <p className="text-xs uppercase tracking-[0.16em] text-[var(--butter)]">
                  订单已提交 · Awaiting payment
                </p>
                <p className="mt-2 font-display text-3xl">{order.id}</p>
                <p className="mt-1 text-sm text-[var(--flour)]/70">
                  状态 Status:{" "}
                  {order.status === "paid"
                    ? "已付款 Paid"
                    : paidClaimed
                      ? "待店主核对 · Pending baker confirmation"
                      : "待付款 Awaiting payment"}
                </p>
                <p className="mt-3 font-display text-2xl">
                  ${order.total.toFixed(2)}
                </p>
                <p className="mt-1 text-sm text-[var(--flour)]/75">
                  {formatPickupDate(order.pickupDate, "zh")} ·{" "}
                  {site.pickup.windowZh}
                </p>
              </div>

              {/* Step 1: notify baker */}
              <div className="space-y-3 border border-[var(--line)] bg-white/50 p-4">
                <p className="font-zh font-medium text-[var(--cocoa)]">
                  ① 把订单发给店主
                  <span className="mt-0.5 block text-sm font-normal text-[var(--cocoa-soft)]">
                    Notify the bakery (orders stay on your phone until you send)
                  </span>
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    className="btn-primary w-full"
                    onClick={openMailto}
                  >
                    邮件通知 Email order
                  </button>
                  {site.orders.notifyPhone.trim() ? (
                    <button
                      type="button"
                      className="btn-ghost w-full justify-center"
                      onClick={openSms}
                    >
                      短信通知 Text order
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn-ghost w-full justify-center"
                    onClick={copySummary}
                  >
                    {copied === "summary"
                      ? "已复制 Copied"
                      : "复制摘要发微信 Copy for WeChat"}
                  </button>
                </div>
                {notifyHint && (
                  <p className="text-xs text-[var(--sage)]">{notifyHint}</p>
                )}
                <p className="text-[11px] leading-relaxed text-[var(--cocoa-soft)]/80">
                  店主微信 WeChat: {site.contact.wechatId}
                  {!isPlaceholderHandle(site.contact.email) && (
                    <>
                      <br />
                      {site.contact.email}
                    </>
                  )}
                </p>
              </div>

              {/* Step 2: pay */}
              <div className="space-y-3 text-sm text-[var(--cocoa)]">
                <p className="font-zh font-medium">
                  ② 付款确认取货名额
                  <span className="mt-0.5 block text-sm font-normal text-[var(--cocoa-soft)]">
                    Pay via Venmo or Zelle — include order ID in the memo
                  </span>
                </p>

                {!paymentConfigured && (
                  <p className="border border-dashed border-[var(--clay)]/40 bg-[var(--mist)] p-3 text-xs text-[var(--cocoa-soft)]">
                    店主尚未填入收款账号。请编辑{" "}
                    <code className="text-[var(--cocoa)]">src/content/site.ts</code>{" "}
                    中的 <code>payment.venmo</code> / <code>payment.zelle</code>
                    。
                    <span className="mt-1 block">
                      Baker: set real Venmo/Zelle handles in site.ts before
                      taking live orders.
                    </span>
                  </p>
                )}

                <ul className="space-y-3 border border-[var(--line)] bg-white/50 p-4">
                  {(showVenmo || isPlaceholderHandle(site.payment.venmo)) && (
                    <li className="flex items-start justify-between gap-2">
                      <span>
                        <strong>Venmo</strong>{" "}
                        <span className="font-mono">
                          {showVenmo
                            ? site.payment.venmo
                            : site.payment.venmo}
                        </span>
                        {!showVenmo && (
                          <span className="mt-0.5 block text-[11px] text-[var(--clay)]">
                            Placeholder — replace in site.ts
                          </span>
                        )}
                      </span>
                      {showVenmo && (
                        <button
                          type="button"
                          className="shrink-0 text-xs underline"
                          onClick={() =>
                            copyText(site.payment.venmo, "venmo")
                          }
                        >
                          {copied === "venmo" ? "Copied" : "Copy"}
                        </button>
                      )}
                    </li>
                  )}
                  {(showZelle || isPlaceholderHandle(site.payment.zelle)) && (
                    <li className="flex items-start justify-between gap-2">
                      <span>
                        <strong>Zelle</strong>{" "}
                        <span className="font-mono">{site.payment.zelle}</span>
                        {showZelle && site.payment.zelleName && (
                          <span className="text-[var(--cocoa-soft)]">
                            {" "}
                            （{site.payment.zelleName}）
                          </span>
                        )}
                        {!showZelle && (
                          <span className="mt-0.5 block text-[11px] text-[var(--clay)]">
                            Placeholder — replace in site.ts
                          </span>
                        )}
                      </span>
                      {showZelle && (
                        <button
                          type="button"
                          className="shrink-0 text-xs underline"
                          onClick={() =>
                            copyText(site.payment.zelle, "zelle")
                          }
                        >
                          {copied === "zelle" ? "Copied" : "Copy"}
                        </button>
                      )}
                    </li>
                  )}
                  <li className="pt-1">
                    <strong>微信支付 WeChat Pay</strong>
                    {showWechatQr ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={site.payment.wechatQrSrc}
                        alt="WeChat Pay QR"
                        className="mt-2 h-28 w-28 rounded-xl border border-[var(--line)] object-contain bg-white"
                      />
                    ) : (
                      <span className="mt-2 flex h-28 w-28 items-center justify-center border border-dashed border-[var(--line)] bg-[var(--mist)] text-center text-[10px] text-[var(--cocoa-soft)]">
                        添加微信索取收款码
                        <br />
                        Ask baker for QR
                      </span>
                    )}
                    <span className="mt-1 block text-xs text-[var(--cocoa-soft)]">
                      {site.payment.wechatNoteZh}
                      <span className="mt-0.5 block">
                        {site.payment.wechatNoteEn}
                      </span>
                    </span>
                  </li>
                </ul>

                <button
                  type="button"
                  disabled={!CARD_PAYMENTS_ENABLED}
                  className={`btn-ghost w-full justify-center text-sm ${
                    CARD_PAYMENTS_ENABLED ? "" : "slot-disabled"
                  }`}
                >
                  信用卡支付（即将推出）· Card checkout soon
                </button>

                <p className="text-xs leading-relaxed text-[var(--cocoa-soft)]">
                  {site.payment.depositPolicyZh}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className="btn-ghost w-full justify-center"
                  onClick={copyId}
                >
                  {copied === "id"
                    ? "已复制 Copied"
                    : "复制订单号 Copy order ID"}
                </button>
                <button
                  type="button"
                  className="btn-primary w-full"
                  onClick={markIvePaid}
                >
                  {paidClaimed
                    ? "已标记「我已付款」· Claimed"
                    : "我已付款 I’ve paid"}
                </button>
                {paidClaimed && order.status !== "paid" && (
                  <p className="text-xs text-[var(--sage)]">
                    感谢！店主在 Venmo / Zelle 核对到账后会确认取货。Thank you —
                    we confirm pickup after payment clears on our side.
                  </p>
                )}
                {order.status === "paid" && (
                  <p className="font-zh text-sm text-[var(--sage)]">
                    ✓ 付款已确认，取货名额已锁定。Payment confirmed — pickup
                    reserved.
                  </p>
                )}

                {/* Gated merchant control — never public */}
                {merchantUnlocked && (
                  <button
                    type="button"
                    className="mt-2 text-left text-xs text-[var(--cocoa-soft)]/70 underline"
                    onClick={merchantMarkPaid}
                  >
                    店主：标记已收款 · Merchant: mark paid
                  </button>
                )}
                {showMerchantGate &&
                  !merchantUnlocked &&
                  site.merchant.unlockPassphrase && (
                    <div className="mt-3 border border-[var(--line)] p-3">
                      <p className="text-[11px] text-[var(--cocoa-soft)]">
                        Merchant unlock (?merchant=1)
                      </p>
                      <div className="mt-2 flex gap-2">
                        <input
                          className="input-field flex-1 text-sm"
                          type="password"
                          value={merchantPass}
                          onChange={(e) => setMerchantPass(e.target.value)}
                          placeholder="Passphrase"
                        />
                        <button
                          type="button"
                          className="btn-ghost text-sm"
                          onClick={() => {
                            if (!tryUnlock(merchantPass)) {
                              setNotifyHint("Passphrase incorrect.");
                            }
                          }}
                        >
                          Unlock
                        </button>
                      </div>
                    </div>
                  )}
              </div>
            </div>
          )}
        </div>

        {step !== "confirm" && (
          <div className="border-t border-[var(--line)] px-5 py-4">
            <div className="mb-3 flex justify-between font-display text-lg text-[var(--cocoa)]">
              <span>合计 Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
            {formError && step === "cart" && (
              <p className="mb-2 text-sm text-[var(--clay)]">{formError}</p>
            )}
            <div className="flex gap-2">
              {step !== "cart" && (
                <button
                  type="button"
                  className="btn-ghost flex-1 justify-center"
                  onClick={() => {
                    setFormError("");
                    setStep(step === "contact" ? "pickup" : "cart");
                  }}
                >
                  上一步 Back
                </button>
              )}
              {step === "cart" && (
                <button
                  type="button"
                  className="btn-primary flex-1"
                  disabled={lines.length === 0}
                  onClick={() => setStep("pickup")}
                >
                  下一步 · Pickup
                </button>
              )}
              {step === "pickup" && (
                <button
                  type="button"
                  className="btn-primary flex-1"
                  onClick={() => {
                    if (!pickupDate) {
                      setFormError(
                        "请选择取货日期 · Choose a pickup date first.",
                      );
                      return;
                    }
                    setFormError("");
                    setStep("contact");
                  }}
                >
                  下一步 · Contact
                </button>
              )}
              {step === "contact" && (
                <button
                  type="button"
                  className="btn-primary flex-1"
                  disabled={total <= 0}
                  onClick={() => void submitOrder()}
                >
                  提交订单 Submit
                </button>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
