"use client";

import type { ReactNode } from "react";

/** نوار جستجوی پنل ادمین — الگوی Coffeshop AdminPanelSearchBar (سکین CITY) */
const SHELL =
  "flex h-12 w-full items-stretch overflow-hidden rounded-2xl border border-gray-200/80 bg-white/95 shadow-sm shadow-black/5 transition focus-within:border-brand/60 focus-within:shadow-[inset_0_0_0_2px_rgba(90,87,214,0.32)] dark:border-white/10 dark:bg-zinc-800/95 dark:focus-within:border-brand/50 dark:focus-within:shadow-[inset_0_0_0_2px_rgba(90,87,214,0.35)]";

export function AdminPanelSearchBar({
  value,
  onChange,
  placeholder = "جستجو...",
  trailing,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  trailing?: ReactNode;
}) {
  return (
    <div className={SHELL}>
      <div className="relative flex min-w-0 flex-1 items-center">
        <svg
          className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-full w-full bg-transparent px-10 text-sm text-ink outline-none placeholder:text-ink-faint dark:text-gray-200"
        />
      </div>
      {trailing && <div className="flex shrink-0 items-center gap-1.5 pe-2">{trailing}</div>}
    </div>
  );
}
