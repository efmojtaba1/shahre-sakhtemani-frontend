"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Menu per Figma «Menu» frame: sliding side menu —
 * header + محصولات accordion (مصالح سفت‌کاری active-orange) + خرید اعتباری/درخواست همکاری/صادرات
 */
const CATEGORIES: {
  label: string;
  active?: boolean;
  children?: string[];
}[] = [
  {
    label: "مصالح سفت کاری",
    active: true,
    children: ["سیمان", "آجر", "سفال"],
  },
  { label: "مصالح نازک کاری" },
  { label: "شیرآلات ساختمانی" },
  { label: "لوازم آشپزخانه" },
];

export function SideMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [expanded, setExpanded] = useState<string | null>("مصالح سفت کاری");

  return (
    <div className={cn("fixed inset-0 z-50", open ? "visible" : "invisible")}>
      <div
        className={cn(
          "absolute inset-0 bg-black/40 transition-opacity",
          open ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          "absolute inset-y-0 right-0 w-[78%] max-w-sm overflow-y-auto bg-white px-5 py-6 shadow-2xl transition-transform duration-300 sm:w-[60%]",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        {/* header */}
        <div className="mb-8 flex items-center justify-between">
          <h2 className="font-display text-2xl text-title-indigo">شهر ساختمانی</h2>
          <button onClick={onClose} aria-label="بستن منو" className="p-1 text-ink-secondary">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {/* products accordion */}
        <div className="mb-4 rounded-2xl bg-field px-5 py-4">
          <span className="text-lg font-medium text-ink-secondary">محصولات</span>
        </div>

        <nav className="space-y-1">
          {CATEGORIES.map((cat) => (
            <div key={cat.label}>
              <button
                onClick={() => setExpanded(expanded === cat.label ? null : cat.label)}
                aria-expanded={expanded === cat.label}
                aria-label={`باز و بسته کردن دسته ${cat.label}`}
                className={cn(
                  "flex w-full items-center justify-between py-3 text-right",
                  cat.active ? "text-lg font-bold text-accent-dark" : "text-lg font-bold text-ink-secondary",
                )}
              >
                <span className="flex items-center gap-2">
                  <span className={cn("size-1.5 rounded-full", cat.active ? "bg-accent-dark" : "bg-ink-secondary")} />
                  {cat.label}
                </span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={cn("transition-transform", expanded === cat.label && "rotate-180")}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {cat.children && expanded === cat.label && (
                <div className="pr-6">
                  {cat.children.map((ch) => (
                    <Link
                      key={ch}
                      href={`/products?category=${encodeURIComponent(ch)}`}
                      onClick={onClose}
                      className="block py-2.5 text-lg text-ink-secondary hover:text-brand"
                    >
                      {ch}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* primary links */}
        <div className="mt-6 space-y-2">
          {[
            ["خرید اعتباری", "/credit"],
            ["درخواست همکاری", "/supplier/register"],
            ["صادرات", "/export"],
            ["استعلام قیمت", "/inquiry"],
            ["مقایسه محصولات", "/compare"],
          ].map(([label, href]) => (
            <Link
              key={label}
              href={href}
              onClick={onClose}
              className="block py-3 text-lg font-bold text-ink-secondary hover:text-brand"
            >
              {label}
            </Link>
          ))}
        </div>
      </aside>
    </div>
  );
}
