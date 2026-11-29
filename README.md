# Studio Bake / 焙室

Pickup-first marketing + ordering site for a two-person handmade bakery serving Greater Boston. Bilingual 中文 + English.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Edit content (one file)

All merchant-editable copy lives in **`src/content/site.ts`**:

| What | Field |
| --- | --- |
| Brand name | `brand.en`, `brand.zh`, `brand.mark` |
| Tagline / hero / about | `tagline`, `hero`, `about` |
| Pickup weekday, window, location, Greater Boston scope | `pickup.*` (`weekdayIndex` drives checkout dates) |
| Venmo / Zelle / WeChat QR | `payment.venmo`, `payment.zelle`, `payment.zelleName`, `payment.wechatQrSrc` |
| How you receive orders | `orders.notifyEmail`, `orders.notifyPhone`, `orders.notifyWebhookUrl` |
| Public contact | `contact.wechatId`, `contact.email` |
| Optional merchant “mark paid” unlock | `merchant.unlockPassphrase` + open site with `?merchant=1` |

Products: **`src/content/products.ts`**.

### Payment setup

1. Replace `payment.venmo` with your real Venmo handle (e.g. `@YourBakery`).
2. Replace `payment.zelle` + `payment.zelleName` with your Zelle email/phone and legal name.
3. Optional: drop a WeChat Pay QR into `public/wechat-pay-qr.png` and set `payment.wechatQrSrc` to `/wechat-pay-qr.png`.
4. Leave a field as `YOUR_…` or empty to keep it marked as unconfigured in the UI.

Customers pay after checkout (order ID in the memo). No monthly fee — Venmo/Zelle/WeChat only. Stripe/card stays a disabled future slot.

### How the baker gets new orders

Orders are saved in the **customer’s browser** (`localStorage`) so the site needs no paid backend. After submit, the confirmation step asks the customer to **notify you**:

1. **Email order** — opens `mailto:` to `orders.notifyEmail` with a full summary.
2. **Text order** — if `orders.notifyPhone` is set, opens an `sms:` draft.
3. **Copy for WeChat** — copies the same summary to paste to your WeChat ID.

Optional: set `orders.notifyWebhookUrl` to a free Google Apps Script / n8n / Make webhook; the site POSTs the order JSON on submit (best-effort, `no-cors`).

There is **no public “mark paid”** control. Customers can tap “I’ve paid” as a local claim only. To unlock a merchant mark-paid control for demos, set `merchant.unlockPassphrase` and open the site with `?merchant=1`.

## Future slots

- Delivery courier: `FutureSlots.tsx` (`DELIVERY_ENABLED`)
- Stripe / card / PayPal: same file (`CARD_PAYMENTS_ENABLED`)
