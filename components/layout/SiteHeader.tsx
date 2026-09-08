"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useI18n, LangSwitcher } from "@/lib/i18n";
import { LiveSearch } from "./LiveSearch";
import { CategoryMegaMenu } from "./CategoryMegaMenu";

/**
 * Site header per mobile reference: compact gradient bar —
 * row 1: فارسی+globe (right) | شهر ساختمانی (left)... actually RTL: title right, فارسی left.
 * row 2: search pill with عمده/خورده tabs (tabs LEFT of search per mobile mock).
 */
export function SiteHeader() {
  const [tab, setTab] = useState<"wholesale" | "retail">("wholesale");
  const [scrolled, setScrolled] = useState(false);
  const { t: dict } = useI18n();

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
      <div className="pb-3 pt-3 md:mx-auto md:max-w-[1440px] md:px-5 md:pb-4 md:pt-4">
        {/* row 1 */}
        <div className="mb-2 flex items-center justify-between md:mb-3">
          <div className="flex items-center gap-3">
            <CategoryMegaMenu />
            <LangSwitcher />
          </div>
          <span className="font-display text-lg md:text-3xl">{dict.siteName}</span>
        </div>

        {/* row 2 — tabs LEFT of search on mobile (per mock), right on desktop */}
        <div className="flex items-center gap-2 rounded-full bg-white/95 p-1 md:gap-3 md:p-1.5">
          {/* search first in DOM = appears right in RTL... mock shows tabs right on mobile */}
          <div className="flex shrink-0 rounded-full bg-field p-0.5 md:p-1">
            {(["wholesale", "retail"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors md:px-4 md:py-1.5 md:text-sm",
                  tab === t ? "bg-header-from text-white" : "text-header-from",
                )}
              >
                {t === "wholesale" ? dict.wholesale : dict.retail}
              </button>
            ))}
          </div>
          <LiveSearch />
        </div>
      </div>
    </header>
  );
}
