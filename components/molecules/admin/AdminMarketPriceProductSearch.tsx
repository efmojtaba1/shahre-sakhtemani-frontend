"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import {
  useMarketPriceProductSearch,
  type AdminMarketPriceProductOption,
} from "@/hooks/queries/use-admin-market-prices";

const INPUT_CLASS =
  "h-11 w-full rounded-xl bg-field ps-12 pe-4 text-sm font-dana outline-none focus:outline-none";

export function AdminMarketPriceProductSearch({
  selected,
  onSelect,
  disabled,
}: {
  selected: AdminMarketPriceProductOption | null;
  onSelect: (product: AdminMarketPriceProductOption | null) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  const { data: results = [], isFetching } = useMarketPriceProductSearch(debounced);
  const showList = open && !selected && query.trim().length > 0;

  function pick(product: AdminMarketPriceProductOption) {
    onSelect(product);
    setQuery("");
    setOpen(false);
    setActiveIndex(0);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!showList) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (results.length === 0 ? 0 : Math.min(i + 1, results.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const product = results[activeIndex];
      if (product) pick(product);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      {/* آیکون جستجو سمت راست فیلد (inline-start در RTL) — همان آیکون نوار جستجوی پنل‌ها */}
      <span className="pointer-events-none absolute inset-y-0 start-4 z-10 flex items-center text-gray-400 dark:text-gray-300">
        <svg
          className="h-5 w-5"
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
          />
        </svg>
      </span>
      <input
        type="text"
        role="combobox"
        aria-controls="market-price-product-listbox"
        aria-expanded={showList}
        aria-autocomplete="list"
        placeholder="جستجوی نام یا بارکد محصول…"
        disabled={disabled}
        value={selected ? selected.name : query}
        onChange={(e) => {
          if (selected) onSelect(null);
          setQuery(e.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        className={`${INPUT_CLASS} ${selected ? "text-orange-300" : "text-ink dark:text-white"}`}
      />
      {showList && (
        <div
          id="market-price-product-listbox"
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-1 shadow-xl shadow-black/10 dark:border-white/15 dark:bg-zinc-900"
        >
          {results.length === 0 ? (
            <p className="px-3 py-2 text-sm font-dana text-gray-500">
              {isFetching ? "در حال جستجو…" : "محصولی یافت نشد"}
            </p>
          ) : (
            results.map((product, index) => (
              <div
                key={product.id}
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(product);
                }}
                className={`cursor-pointer rounded-xl px-3 py-2 text-sm font-dana transition ${
                  index === activeIndex
                    ? "bg-orange-50 text-zinc-800 dark:bg-orange-500/15 dark:text-white"
                    : "text-zinc-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-zinc-800"
                }`}
              >
                {product.name}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
