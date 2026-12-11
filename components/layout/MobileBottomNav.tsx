"use client";
import Image from "next/image";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SideMenu } from "./SideMenu";
import { useCartStore } from "@/stores/cart";
import { isAuthed } from "@/lib/api/client";

/**
 * نویگیشن پایین موبایل — دقیقاً طبق Footer.png فیگما:
 * راست→چپ: [همبرگر منو] [دسته‌بندی] [لوگوی CITY وسط] [حساب کاربری] [سبد خرید]
 * سبد از چپ باز می‌شود؛ منوها از راست (SideMenu).
 */
export function MobileBottomNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [authed, setAuthed] = useState(false);
  const cartOpen = useCartStore((s) => s.open);
  const cartCount = useCartStore((s) => s.count());
  const pathname = usePathname();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- کوکی hint فقط بعد از mount خواندنی است؛ خواندن در فاز رندر باعث hydration mismatch در href لینک می‌شود
    setAuthed(isAuthed());
  }, [pathname]);

  const userHref = authed ? "/account" : "/login";

  // پنل ادمین ناوبری موبایل خودش را دارد (AdminMobileNav) — این نوار فروشگاهی
  // نباید روی صفحات /admin دیده شود.
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      <nav
        aria-label="نویگیشن موبایل"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-white/95 backdrop-blur md:hidden"
      >
        <div className="mx-auto flex max-w-lg items-center justify-between px-5 pb-[max(env(safe-area-inset-bottom),0.6rem)] pt-2">
          {/* منو */}
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="منو"
            className="flex size-10 items-center justify-center text-ink-secondary transition-colors active:text-brand"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          {/* دسته‌بندی‌ها */}
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="دسته‌بندی محصولات"
            className="flex size-10 items-center justify-center text-ink-secondary transition-colors active:text-brand"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <rect x="4" y="4" width="6.5" height="6.5" rx="2" />
              <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" />
              <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" />
              <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" />
            </svg>
          </button>

          {/* لوگو وسط */}
          <Link href="/" aria-label="شهر ساختمانی" className="flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <Image src="/logo.png" alt="شهر ساختمانی" width={990} height={1008} priority sizes="(max-width: 768px) 44px, 48px" className="h-11 w-auto" />
          </Link>

          {/* کاربر */}
          <Link
            href={userHref}
            aria-label="حساب کاربری"
            className="flex size-10 items-center justify-center text-ink-secondary transition-colors active:text-brand"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <circle cx="12" cy="8" r="3.4" />
              <path d="M5 19.5c1.2-3 3.9-4.5 7-4.5s5.8 1.5 7 4.5" />
            </svg>
          </Link>

          {/* سبد خرید */}
          <button
            onClick={cartOpen}
            aria-label="سبد خرید"
            className="relative flex size-10 items-center justify-center text-ink-secondary transition-colors active:text-brand"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h12.6a1 1 0 0 1 .97 1.25l-1.5 6a1 1 0 0 1-.97.75H7.9a1 1 0 0 1-.97-.75L4.5 4.75A1 1 0 0 0 3.53 4H2" />
              <circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="15" cy="20" r="1.4" fill="currentColor" stroke="none" />
            </svg>
            {cartCount > 0 && (
              <span className="badge-center absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>

        </div>
      </nav>

      <SideMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* فاصله تا نویگیشن پایین (فقط موبایل) */}
      <div className="h-20 md:hidden" aria-hidden />
    </>
  );
}
