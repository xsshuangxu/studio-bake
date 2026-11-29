import { products, priceOf } from "@/content/products";
import { site } from "@/content/site";
import type { Order, OrderStatus } from "./types";

const STORAGE_KEY = "studio-bake-orders-v1";

function readAll(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Order[];
  } catch {
    return [];
  }
}

function writeAll(orders: Order[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

/** Generate a short unique order reference like SB-A7K2M9 */
export function makeOrderId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const mark = (site.brand.mark || "SB").replace(/[^A-Za-z0-9]/g, "").slice(0, 4) || "SB";
  return `${mark}-${suffix}`;
}

export function saveOrder(order: Order): void {
  const all = readAll();
  all.unshift(order);
  writeAll(all);
}

export function getOrder(id: string): Order | undefined {
  return readAll().find((o) => o.id === id);
}

export function listOrders(): Order[] {
  return readAll();
}

export function updateOrderStatus(
  id: string,
  status: OrderStatus,
  extra?: Partial<Order>,
): Order | undefined {
  const all = readAll();
  const idx = all.findIndex((o) => o.id === id);
  if (idx < 0) return undefined;
  all[idx] = {
    ...all[idx],
    ...extra,
    status,
    ...(status === "paid" && !all[idx].paidAt
      ? { paidAt: new Date().toISOString() }
      : {}),
  };
  writeAll(all);
  return all[idx];
}

/** Upcoming pickup dates matching site.pickup.weekdayIndex (local calendar). */
export function upcomingPickupDates(count = 4): string[] {
  const weekday = site.pickup.weekdayIndex;
  const out: string[] = [];
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  for (let i = 0; i < 60 && out.length < count; i++) {
    const candidate = new Date(d);
    candidate.setDate(d.getDate() + i);
    if (candidate.getDay() === weekday) {
      const lead = new Date();
      lead.setHours(0, 0, 0, 0);
      const diff =
        (candidate.getTime() - lead.getTime()) / (1000 * 60 * 60 * 24);
      if (diff >= 2) {
        out.push(candidate.toISOString().slice(0, 10));
      }
    }
  }
  return out;
}

export function formatPickupDate(isoDate: string, locale: "zh" | "en"): string {
  const [y, m, day] = isoDate.split("-").map(Number);
  const d = new Date(y, m - 1, day);
  if (locale === "zh") {
    return `${y}年${m}月${day}日 ${site.pickup.weekdayZh}`;
  }
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Plain-text summary for email / SMS / WeChat paste. */
export function formatOrderSummary(order: Order): string {
  const lines = order.lines
    .map((l) => {
      const p = products.find((x) => x.id === l.productId);
      if (!p) return `• ${l.productId} × ${l.quantity}`;
      return `• ${p.nameZh} / ${p.nameEn} × ${l.quantity} — $${(
        priceOf(p) * l.quantity
      ).toFixed(2)}`;
    })
    .join("\n");

  const contact = [
    `Name: ${order.contact.name}`,
    `Phone: ${order.contact.phone}`,
    order.contact.wechat ? `WeChat: ${order.contact.wechat}` : null,
    order.contact.note ? `Note: ${order.contact.note}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    `${site.brand.zh} ${site.brand.en} — new order`,
    `Order ID: ${order.id}`,
    `Total: $${order.total.toFixed(2)}`,
    `Pickup: ${formatPickupDate(order.pickupDate, "en")} · ${site.pickup.windowEn}`,
    `Status: ${order.status}`,
    "",
    "Items:",
    lines,
    "",
    "Contact:",
    contact,
    "",
    `Please confirm after Venmo/Zelle clears. Memo: ${order.id}`,
  ].join("\n");
}

export function buildMailtoHref(order: Order): string | null {
  const to = site.orders.notifyEmail.trim();
  if (!to || to.includes("YOUR_") || to.includes("example.com")) return null;
  const subject = encodeURIComponent(
    `${site.orders.emailSubjectEn} ${order.id}`,
  );
  const body = encodeURIComponent(formatOrderSummary(order));
  return `mailto:${to}?subject=${subject}&body=${body}`;
}

export function buildSmsHref(order: Order): string | null {
  const phone = site.orders.notifyPhone.trim();
  if (!phone) return null;
  const body = encodeURIComponent(
    formatOrderSummary(order).slice(0, 400),
  );
  return `sms:${phone}?&body=${body}`;
}

/** Fire-and-forget optional webhook (Google Apps Script / n8n / Make). */
export async function postOrderWebhook(order: Order): Promise<boolean> {
  const url = site.orders.notifyWebhookUrl.trim();
  if (!url) return false;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "studio-bake",
        order,
        summary: formatOrderSummary(order),
      }),
      mode: "no-cors",
    });
    return true;
  } catch {
    return false;
  }
}

export function isPlaceholderHandle(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  return (
    v.includes("YOUR_") ||
    v.includes("example.com") ||
    v === "@YOUR_VENMO_HANDLE"
  );
}
