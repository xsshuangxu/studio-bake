/**
 * ============================================================
 * EDITABLE SITE CONTENT — change brand / pickup / payments here
 * ============================================================
 * Brand rename: update `brand` (en + zh) and `tagline`.
 * Pickup: update `pickup` (weekdayIndex, window, location, notes).
 * Payment: replace Venmo / Zelle / WeChat fields with your real handles.
 * Orders: set `orders.notifyEmail` (and optional phone / webhook) so
 *         customers can send you the order summary after checkout.
 */

export const site = {
  brand: {
    en: "Studio Bake",
    zh: "焙室",
    /** Short mark used in order IDs (e.g. SB-A7K2M9) */
    mark: "SB",
  },
  tagline: {
    zh: "手工面包与蛋糕，大波士顿预约自取",
    en: "Handmade bread & cakes — Greater Boston scheduled pickup",
  },
  hero: {
    headlineZh: "慢慢发酵，准时取走",
    headlineEn: "Slow-fermented. Ready when you are.",
    supportZh:
      "两人小店，服务大波士顿。每周限量烘焙。先下单并通知店主，付款后确认取货。",
    supportEn:
      "A two-person bakery serving Greater Boston. Order ahead, notify us, pay to confirm, then pick up.",
    ctaZh: "浏览本周菜单",
    ctaEn: "Browse this week’s menu",
  },
  about: {
    zh: "我们是服务大波士顿（Greater Boston）的两人手工烘焙工作室。面团过夜发酵，蛋糕按单现做。目前以预约自取为主，暂不提供当日配送。含麸质与坚果；如有过敏请在备注说明。",
    en: "We are a two-person handmade bakery serving Greater Boston. Dough rests overnight; cakes are baked to order. Pickup is our primary path — no same-day delivery for now. Contains gluten & nuts; note allergies when you order.",
  },
  /**
   * Pickup schedule — edit freely for your real meetup.
   * weekdayIndex: 0=Sun … 6=Sat (drives available checkout dates).
   * Times are America/New_York (Eastern).
   */
  pickup: {
    weekdayIndex: 6,
    weekdayZh: "周六",
    weekdayEn: "Saturday",
    windowZh: "下午 1:00–4:00（美东时间）",
    windowEn: "1:00–4:00 PM Eastern",
    locationZh: "剑桥 / Allston 交接点（下单后微信或短信确认具体地址）",
    locationEn:
      "Cambridge / Allston meetup (exact spot confirmed by WeChat or text after order)",
    areaNoteZh: "大波士顿范围：也可协调唐人街 / 波士顿市区附近取货（需提前备注）",
    areaNoteEn:
      "Greater Boston — Chinatown / downtown meetup can be arranged with a note",
    leadTimeZh: "请至少提前 2 天下单（建议周四晚前订本周六）",
    leadTimeEn:
      "Order at least 2 days ahead (ideally by Thursday evening for Saturday)",
    scopeZh: "服务范围：大波士顿（Cambridge、Allston、Boston 及邻近社区）",
    scopeEn:
      "Service area: Greater Boston (Cambridge, Allston, Boston & nearby)",
  },
  payment: {
    /**
     * Replace these with your real merchant handles before taking orders.
     * Leave a field empty ("") to hide that method on the confirmation page.
     */
    venmo: "@YOUR_VENMO_HANDLE",
    zelle: "YOUR_ZELLE_EMAIL_OR_PHONE",
    zelleName: "YOUR NAME",
    /** Path under /public, or a full URL. Empty = show “ask baker for QR”. */
    wechatQrSrc: "",
    wechatNoteZh: "微信支付：添加店主微信后索取收款码（或替换 wechatQrSrc）",
    wechatNoteEn:
      "WeChat Pay: add our WeChat for the QR (or set payment.wechatQrSrc)",
    depositPolicyZh:
      "取货前需完成付款以确认名额。鼓励全额 Venmo / Zelle；若已付定金，余款可到店结清。不鼓励仅现金取货。",
    depositPolicyEn:
      "Pay before pickup to lock your spot. Prefer full Venmo/Zelle. Remainder at pickup only if a deposit was paid. Cash-only at pickup is discouraged.",
  },
  /**
   * How the baker receives new orders (no paid SaaS required).
   * After checkout, the customer taps Email / Text / Copy to send you the summary.
   * Optional webhook: POST JSON to a free Google Apps Script / n8n / Make URL.
   */
  orders: {
    notifyEmail: "YOUR_ORDERS_EMAIL@example.com",
    /** E.164 or local US number for sms: links, e.g. "+16175551212". Empty = hide SMS. */
    notifyPhone: "",
    /** Optional free webhook inbox — leave "" to skip. */
    notifyWebhookUrl: "",
    emailSubjectZh: "焙室新订单",
    emailSubjectEn: "Studio Bake new order",
  },
  contact: {
    wechatId: "YOUR_WECHAT_ID",
    email: "YOUR_CONTACT_EMAIL@example.com",
  },
  /**
   * Merchant-only “mark paid” control. Hidden from the public by default.
   * To show it: open the site with ?merchant=1 and enter this passphrase once
   * (stored in sessionStorage). Leave empty to disable entirely.
   */
  merchant: {
    unlockPassphrase: "",
  },
} as const;

export type SiteConfig = typeof site;
