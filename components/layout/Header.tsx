"use client";

import Link from "next/link";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

/**
 * Header per Figma (1440×136): logo, search, icons — sticky.
 */
export function Header() {
  const openCart = useCartStore((s) => s.open);
  const count = useCartStore((s) => s.lines.reduce((a, l) => a + l.qty, 0));

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-[88px] max-w-[1280px] items-center gap-6 px-4">
        {/* logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="font-display text-xl text-primary">شهر ساختمانی</span>
        </Link>

        {/* search */}
        <div className="relative flex-1 max-w-[560px]">
          <input
            type="search"
            placeholder="جستجو در محصولات..."
            className="h-11 w-full rounded-xl bg-surface-muted pr-11 pl-4 text-sm outline-none border border-transparent focus:border-border-subtle focus:bg-surface"
          />
          <svg
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
            width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.8"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </div>

        {/* actions */}
        <div className="flex items-center gap-2">
          <HeaderButton label="ورود | ثبت‌نام" href="/login" />
          <HeaderButton label="سبد خرید" onClick={openCart} badge={count || undefined} />
        </div>
      </div>
    </header>
  );
}

function HeaderButton({
  label,
  href,
  onClick,
  badge,
}: {
  label: string;
  href?: string;
  onClick?: () => void;
  badge?: number;
}) {
  const cls = cn(
    "relative flex h-10 items-center gap-2 rounded-xl border border-border-subtle px-4",
    "text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-primary",
  );
  const inner = (
    <>
      {label}
      {badge !== undefined && (
        <span className="badge-center num absolute -top-2 -left-2 flex size-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-ink">
          {badge}
        </span>
      )}
    </>
  );
  return href ? (
    <Link href={href} className={cls}>{inner}</Link>
  ) : (
    <button onClick={onClick} className={cls}>{inner}</button>
  );
}
