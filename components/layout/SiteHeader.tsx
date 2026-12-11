"use client";
import Image from "next/image";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useI18n, LangSwitcher } from "@/lib/i18n";
import { LiveSearch } from "./LiveSearch";
import { CategoryMegaMenu } from "./CategoryMegaMenu";
import { useCartStore } from "@/stores/cart";

/**
 * هدر دسکتاپ — دقیقاً طبق خروجی فیگما (هدر دسکتاپ.png):
 * یک باند گرادیان سرمه‌ای با دو ردیف:
 *  ردیف بالا: لوگوی CITY سفید (راست) · پیل سفید سرچ [خرید عمده | خرید خورده | input] (وسط) · آیکون‌های cart/user/globe (چپ)
 *  ردیف پایین (وسط): محصولات ⌄ · خرید اعتباری · صادرات · درخواست همکاری
 * موبایل همان هدر قبلی فشرده می‌ماند (مرجع موبایل جدا بود).
 */

export function SiteHeader() {
  const [tab, setTab] = useState<"wholesale" | "retail">("wholesale");
  const [scrolled, setScrolled] = useState(false);
  const { t: dict } = useI18n();
  const cartOpen = useCartStore((s) => s.open);
  const cartCount = useCartStore((s) => s.count());

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-gradient-to-b from-header-from to-header-to text-white transition-shadow",
        scrolled && "shadow-lg",
      )}
    >
      {/* ── موبایل: هدر فشرده قبلی ── */}
      <div className="pb-3 pt-3 md:hidden">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CategoryMegaMenu />
            <LangSwitcher />
          </div>
          <span className="font-display text-lg">{dict.siteName}</span>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-white/95 p-1">
          <div className="flex shrink-0 rounded-full bg-field p-0.5">
            {(["wholesale", "retail"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors",
                  tab === t
                    ? "bg-white text-header-from shadow-sm"
                    : "text-header-from/80",
                )}
              >
                {t === "wholesale" ? dict.wholesale : dict.retail}
              </button>
            ))}
          </div>
          <LiveSearch />
        </div>
      </div>

      {/* ── دسکتاپ: طرح فیگما ── */}
      <div className="hidden md:block">
        <div className="mx-auto max-w-[1440px] px-10">
          {/* row 1 */}
          <div className="flex items-center justify-between gap-6 pt-4">
            {/* راست: لوگو */}
            <Link href="/" aria-label={dict.siteName} className="flex shrink-0 items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <Image src="/logo.png" alt={dict.siteName} width={990} height={1008} priority sizes="(max-width: 768px) 44px, 48px" className="h-12 w-auto" />
            </Link>

            {/* وسط: پیل جستجو */}
            <div className="flex h-14 min-w-0 flex-1 items-center rounded-full bg-white/95 pe-1.5 ps-1.5">
              <button
                onClick={() => setTab("wholesale")}
                className={cn(
                  "shrink-0 rounded-full px-6 py-2.5 text-sm font-bold transition-colors",
                  tab === "wholesale" ? "bg-header-from text-white" : "text-header-from hover:bg-field",
                )}
              >
                خرید عمده
              </button>
              <button
                onClick={() => setTab("retail")}
                className={cn(
                  "shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition-colors",
                  tab === "retail" ? "bg-header-from text-white" : "text-header-from hover:bg-field",
                )}
              >
                خرید خورده
              </button>
              <span aria-hidden className="h-6 w-px shrink-0 bg-header-from/25" />
              <div className="min-w-0 flex-1">
                <LiveSearch />
              </div>
            </div>

            {/* چپ: آیکون‌ها */}
            <div className="flex shrink-0 items-center gap-5">
              <button
                onClick={cartOpen}
                aria-label="سبد خرید"
                className="relative transition-opacity hover:opacity-80"
              >
                <CartIcon />
                {cartCount > 0 && (
                  <span className="badge-center absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </button>
              <Link href="/account" aria-label="حساب کاربری" className="transition-opacity hover:opacity-80">
                <UserIcon />
              </Link>
              <LangSwitcher compact />
            </div>
          </div>

          {/* row 2 — نویگیشن پایین، وسط‌چین */}
          <nav className="flex items-center justify-center gap-6 pb-3 pt-1 text-[15px] font-bold lg:gap-8">
            <CategoryMegaMenu />
            <Link href="/products" className="transition-opacity hover:opacity-80">
              فروشگاه
            </Link>
            <Link href="/blog" className="transition-opacity hover:opacity-80">
              بلاگ
            </Link>
            <Link href="/about" className="transition-opacity hover:opacity-80">
              درباره ما
            </Link>
            <Link href="/contact" className="transition-opacity hover:opacity-80">
              تماس با ما
            </Link>
            <Link href="/credit" className="transition-opacity hover:opacity-80">
              خرید اعتباری
            </Link>
            <Link href="/export" className="transition-opacity hover:opacity-80">
              صادرات
            </Link>
            <Link href="/supplier/register" className="transition-opacity hover:opacity-80">
              درخواست همکاری
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}

function CartIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 8h12.6a1 1 0 0 1 .97 1.25l-1.5 6a1 1 0 0 1-.97.75H7.9a1 1 0 0 1-.97-.75L4.5 4.75A1 1 0 0 0 3.53 4H2" />
      <circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="15" cy="20" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="8" r="3.6" />
      <ellipse cx="12" cy="17.5" rx="5.5" ry="3.5" />
    </svg>
  );
}
