"use client";

import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { useCart } from "./CartProvider";

export function Header() {
  const { count, setCheckoutOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function go(href: string) {
    setMenuOpen(false);
    window.location.hash = href.replace("#", "");
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background,box-shadow,backdrop-filter] duration-300 ${
        scrolled || menuOpen
          ? "border-b border-[var(--line)] bg-[var(--paper)]/92 shadow-[0_8px_30px_rgba(28,20,16,0.08)] backdrop-blur-md"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-8">
        <a
          href="#top"
          className={`group flex items-baseline gap-2 px-1 py-1 ${
            scrolled || menuOpen
              ? "text-[var(--cocoa)]"
              : "text-[var(--paper)] drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]"
          }`}
        >
          <span className="font-display text-xl tracking-tight md:text-2xl">
            {site.brand.zh}
          </span>
          <span
            className={`text-sm ${
              scrolled || menuOpen
                ? "text-[var(--cocoa-soft)]/70"
                : "text-[var(--flour)]/85"
            }`}
          >
            {site.brand.en}
          </span>
        </a>

        <nav
          className={`hidden items-center gap-6 text-sm md:flex ${
            scrolled
              ? "text-[var(--cocoa-soft)]"
              : "text-[var(--flour)]/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)]"
          }`}
        >
          <a href="#menu" className="hover:opacity-100 hover:underline">
            菜单 Menu
          </a>
          <a href="#pickup" className="hover:opacity-100 hover:underline">
            自取 Pickup
          </a>
          <a href="#about" className="hover:opacity-100 hover:underline">
            关于 About
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-ghost text-sm md:hidden"
            aria-expanded={menuOpen}
            aria-label="Menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? "关闭" : "菜单"}
          </button>
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() => setCheckoutOpen(true)}
            aria-label="Open cart"
          >
            <span className="font-zh">订单</span>
            <span className="text-[var(--cocoa-soft)]/60">/</span>
            <span>Order</span>
            {count > 0 && (
              <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center bg-[var(--cocoa)] px-1.5 text-xs text-[var(--paper)]">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-[var(--line)] bg-[var(--paper)] px-5 py-4 md:hidden">
          <ul className="space-y-3 text-base text-[var(--cocoa)]">
            <li>
              <button
                type="button"
                className="w-full py-1 text-left font-medium"
                onClick={() => go("#menu")}
              >
                菜单 Menu
              </button>
            </li>
            <li>
              <button
                type="button"
                className="w-full py-1 text-left font-medium"
                onClick={() => go("#pickup")}
              >
                自取 Pickup
              </button>
            </li>
            <li>
              <button
                type="button"
                className="w-full py-1 text-left font-medium"
                onClick={() => go("#about")}
              >
                关于 About
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
