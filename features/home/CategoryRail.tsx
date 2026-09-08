"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Category rail per mobile mock: horizontal scroll (snap), arrow buttons scroll
 * by one "page". On desktop (md+) the grid shows all at once and arrows hide.
 */
const CATEGORIES = [
  { title: "مصالح سفت کاری", icon: "🧱", active: true },
  { title: "مصالح نازک کاری", icon: "🖌️" },
  { title: "آهن آلات", icon: "🏗️" },
  { title: "تجهیزات آشپزخانه", icon: "🚰" },
  { title: "شیرآلات ساختمانی", icon: "🔧" },
  { title: "لوازم آشپزخانه", icon: "🍽️" },
];

export function CategoryRail() {
  const rail = useRef<HTMLDivElement>(null);

  const scroll = (dir: 1 | -1) => {
    rail.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  return (
    <div className="relative">
      {/* arrows — visible on mobile only */}
      <div className="absolute inset-y-0 left-0 z-10 flex items-center pl-1 md:hidden">
        <button
          onClick={() => scroll(-1)}
          aria-label="قبلی"
          className="flex size-9 items-center justify-center rounded-full border border-ink-faint/50 bg-white/90 text-ink-secondary shadow-sm"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      <div className="absolute inset-y-0 right-0 z-10 flex items-center pr-1 md:hidden">
        <button
          onClick={() => scroll(1)}
          aria-label="بعدی"
          className="flex size-9 items-center justify-center rounded-full border border-ink-faint/50 bg-white/90 text-ink-secondary shadow-sm"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      </div>

      <div
        ref={rail}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-2xl bg-[#f7f5f2] p-4 [-ms-overflow-style:none] [scrollbar-width:none] md:grid md:grid-cols-6 md:gap-4 md:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {CATEGORIES.map((cat) => (
          <div
            key={cat.title}
            className={cn(
              "flex w-28 shrink-0 snap-start flex-col items-center gap-2.5 rounded-2xl border-2 bg-white p-4 transition-all hover:shadow-lg md:w-auto",
              cat.active ? "border-accent" : "border-transparent",
            )}
          >
            <span className="text-4xl md:text-5xl">{cat.icon}</span>
            <span
              className={cn(
                "text-center text-[11px] font-bold leading-4 md:text-sm md:leading-5",
                cat.active ? "text-accent-dark" : "text-ink-secondary",
              )}
            >
              {cat.title}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
