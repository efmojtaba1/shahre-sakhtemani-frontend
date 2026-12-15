"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * آکاردئون سوالات متداول صفحه اعتباری.
 * تنها بخش تعاملی صفحه است، تا خود صفحه سرور-کامپوننت بماند.
 */
export function CreditFaq({ items }: { items: string[][] }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="space-y-2.5">
      {items.map(([q, a], i) => (
        <div key={q} className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <button
            onClick={() => setOpenFaq(openFaq === i ? null : i)}
            className="flex w-full items-center justify-between px-5 py-4 text-right text-sm font-bold text-ink"
          >
            {q}
            <span className={cn("text-brand transition-transform", openFaq === i && "rotate-180")}>▾</span>
          </button>
          {openFaq === i && (
            <p className="border-t border-border-subtle/50 px-5 py-4 text-sm leading-7 text-ink-secondary">{a}</p>
          )}
        </div>
      ))}
    </div>
  );
}
