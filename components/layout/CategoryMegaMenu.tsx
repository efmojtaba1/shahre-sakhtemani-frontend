"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * MegaMenu ۳ سطحی با انیمیشن hover (doc lines 208-209, 290-305):
 * مصالح ساختمانی > مصالح پودری > سیمان > کارخانه‌ها
 * desktop فقط (موبایل از SideMenu استفاده می‌کند).
 */

const MENU: {
  label: string;
  href: string;
  children?: {
    label: string;
    href: string;
    children?: { label: string; href: string }[];
  }[];
}[] = [
  {
    label: "سیمان",
    href: "/products?category=سیمان",
    children: [
      {
        label: "سیمان پورتلند",
        href: "/products?category=سیمان-پورتلند",
        children: [
          { label: "سیمان تهران", href: "/products?category=سیمان&brand=تهران" },
          { label: "سیمان ساوه", href: "/products?category=سیمان&brand=ساوه" },
          { label: "سیمان فسا", href: "/products?category=سیمان&brand=فسا" },
          { label: "سیمان آبیک", href: "/products?category=سیمان&brand=آبیک" },
          { label: "سیمان هگمتان", href: "/products?category=سیمان&brand=هگمتان" },
        ],
      },
      { label: "سیمان سفید", href: "/products?category=سیمان-سفید" },
      { label: "سیمان سیاه فله", href: "/products?category=سیمان-فله" },
    ],
  },
  {
    label: "گچ",
    href: "/products?category=گچ",
    children: [
      {
        label: "گچ روکار",
        href: "/products?category=گچ-روکار",
        children: [
          { label: "گچ سفیدکوه", href: "/products?category=گچ&brand=سفیدکوه" },
          { label: "گچ سمنان", href: "/products?category=گچ&brand=سمنان" },
        ],
      },
      { label: "گچ زیرکار", href: "/products?category=گچ-زیرکار" },
      { label: "گچ خاک", href: "/products?category=گچ-خاک" },
    ],
  },
  {
    label: "دیوارچینی",
    href: "/products?category=دیوارچینی",
    children: [
      { label: "آجر و سفال", href: "/products?category=آجر-سفال" },
      { label: "بلوک و لیکا", href: "/products?category=بلوک" },
      { label: "هبلکس", href: "/products?category=هبلکس" },
    ],
  },
  { label: "خرید اعتباری", href: "/credit" },
  { label: "صادرات", href: "/export" },
  { label: "ثبت‌نام تامین‌کننده", href: "/supplier/register" },
];

export function CategoryMegaMenu() {
  const [open, setOpen] = useState(false);
  // سطح ۲ و ۳ state جدا دارند — state مشترک باعث می‌شد هاور روی آیتم سطح ۲
  // کلِ flyout را unmount کند (شرط openSub === item.label می‌شکست).
  const [openSub, setOpenSub] = useState<string | null>(null);
  const [openSubSub, setOpenSubSub] = useState<string | null>(null);

  return (
    <nav
      className="relative hidden md:block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => { setOpen(false); setOpenSub(null); setOpenSubSub(null); }}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all hover:bg-white/10"
      >
        محصولات
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mt-0.5">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* level 1 */}
      <div
        className={cn(
          "absolute right-0 top-full z-50 w-64 origin-top rounded-2xl bg-white p-2 shadow-[var(--shadow-overlay)] transition-all duration-200",
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
        )}
      >
        {MENU.map((item) => (
          <div key={item.label} className="relative">
            <Link
              href={item.href}
              onMouseEnter={() => { setOpenSub(item.children ? item.label : null); setOpenSubSub(null); }}
              className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm text-ink-secondary transition-all hover:scale-[1.02] hover:bg-surface-muted hover:font-bold hover:text-ink"
            >
              {item.label}
              {item.children && <SubChevron />}
            </Link>

            {/* level 2 */}
            {item.children && openSub === item.label && (
              <div className="absolute right-full top-0 w-60 rounded-2xl bg-white p-2 shadow-[var(--shadow-overlay)]">
                {item.children.map((sub) => (
                  <div key={sub.label} className="relative">
                    <Link
                      href={sub.href}
                      onMouseEnter={() => setOpenSubSub(sub.children ? item.label + ":" + sub.label : null)}
                      className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm text-ink-secondary transition-all hover:scale-[1.02] hover:bg-surface-muted hover:font-bold hover:text-ink"
                    >
                      {sub.label}
                      {sub.children && <SubChevron />}
                    </Link>

                    {/* level 3 — کارخانه‌ها */}
                    {sub.children && openSubSub === item.label + ":" + sub.label && (
                      <div className="absolute right-full top-0 w-52 rounded-2xl bg-white p-2 shadow-[var(--shadow-overlay)]">
                        {sub.children.map((leaf) => (
                          <Link
                            key={leaf.label}
                            href={leaf.href}
                            className="block rounded-xl px-4 py-2 text-sm text-ink-secondary transition-all hover:scale-[1.02] hover:bg-surface-muted hover:font-bold hover:text-ink"
                          >
                            {leaf.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}

/**
 * فلش زیرمنو — SVG به‌جای کاراکتر متنی «‹»: کاراکتر متنی در متن RTL
 * توسط bidi مرورگر آینه می‌شود و برعکس (رو به راست) رندر می‌شد،
 * در حالی که flyout با right-full به سمت چپ باز می‌شود.
 */
function SubChevron() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0 text-ink-faint"
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
