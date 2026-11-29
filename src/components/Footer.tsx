import { site } from "@/content/site";

function isUnset(value: string) {
  const v = value.trim();
  return !v || v.includes("YOUR_") || v.includes("example.com");
}

export function Footer() {
  const email = site.contact.email;
  const wechat = site.contact.wechatId;
  const emailReady = !isUnset(email);
  const wechatReady = !isUnset(wechat);

  return (
    <footer className="border-t border-[var(--line)] bg-[var(--mist)]/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 md:flex-row md:items-end md:justify-between md:px-8">
        <div>
          <p className="font-display text-3xl text-[var(--cocoa)]">
            <span className="font-zh">{site.brand.zh}</span>
            <span className="ml-2 text-lg text-[var(--cocoa-soft)]/70">
              {site.brand.en}
            </span>
          </p>
          <p className="mt-2 max-w-sm text-sm text-[var(--cocoa-soft)]">
            {site.tagline.zh}
            <span className="mt-1 block opacity-75">{site.tagline.en}</span>
          </p>
        </div>
        <div className="text-sm text-[var(--cocoa-soft)]">
          <p>
            WeChat{" "}
            {wechatReady ? wechat : "（编辑 site.ts · set contact.wechatId）"}
          </p>
          <p>
            {emailReady
              ? email
              : "Email（编辑 site.ts · set contact.email）"}
          </p>
          <p className="mt-3 text-xs opacity-60">
            两人手工 · Greater Boston · Pickup first
          </p>
        </div>
      </div>
    </footer>
  );
}
