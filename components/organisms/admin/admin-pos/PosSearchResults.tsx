"use client";

import type { RefObject } from "react";
import { Button } from "@/components/atoms/Button";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import type { PosSearchProduct } from "@/types/pos";

export interface PosSearchResultsProps {
  search: string;
  searching: boolean;
  /** نتایج خام — فقط برای پیام «چیزی پیدا نشد» */
  results: PosSearchProduct[];
  /** نتایج فیلترشده/مرتب‌شده برای نمایش */
  displayedResults: PosSearchProduct[];
  resultsRef: RefObject<HTMLDivElement | null>;
  viewportRef: RefObject<HTMLDivElement | null>;
  /** ارتفاع اندازه‌گیری‌شدهٔ لیست برای اسکرول داخلی */
  height: number | null;
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onAddToCart: (product: PosSearchProduct) => void;
  t: (key: string) => string;
  formatMoney: (amount: number) => string;
}

/** دراپ‌داون نتایج جستجوی محصول در POS + پیام خالی بودن نتیجه */
export function PosSearchResults({
  search,
  searching,
  results,
  displayedResults,
  resultsRef,
  viewportRef,
  height,
  activeIndex,
  onActiveIndexChange,
  onAddToCart,
  t,
  formatMoney,
}: PosSearchResultsProps) {
  return (
    <>
      {(displayedResults.length > 0 || (searching && search.trim())) && (
      <div
        ref={resultsRef}
        className="absolute inset-x-0 top-full z-40 mt-1 overflow-hidden rounded-2xl border border-gray-200 bg-white p-1 shadow-xl shadow-black/10 dark:border-white/15 dark:bg-zinc-900"
        style={height !== null ? { height: height } : undefined}
      >
          {displayedResults.length === 0 ? (
            <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-300">
              {t("admin.posProductSearching")}
            </p>
          ) : (
            <div
              ref={viewportRef}
              className="flex min-h-0 h-full flex-col"
            >
              <AdminListWithScrollbarRail
                contentKey={`${search}-${displayedResults.map((product) => product.id).join(",")}`}
                snapRows={false}
                listRingClassName="rounded-xl border-0 bg-white dark:bg-zinc-900"
              >
                <div role="listbox" aria-label={t("admin.posSearchPlaceholder")} className="flex flex-col gap-2 p-1">
                  {displayedResults.map((product, index) => (
                    <div
                      key={product.id}
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseEnter={() => onActiveIndexChange(index)}
                      onClick={() => onAddToCart(product)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${index === activeIndex ? "border-orange-300 bg-orange-50 dark:border-orange-300/50 dark:bg-orange-500/15" : "border-gray-200 bg-white hover:border-orange-200 dark:border-white/15 dark:bg-zinc-800"}`}
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-gray-50 dark:bg-zinc-700">
                        {product.main_image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={uploadedDisplayUrl(product.main_image)} alt={product.name} className="h-full w-full object-cover" />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-dana-medium text-sm text-zinc-700 dark:text-white">
                          {product.name}
                        </div>
                        <div className="truncate text-xs text-gray-400">
                          {product.category_name} • بارکد: {product.barcode ?? "—"}
                        </div>
                        {product.variations.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {product.variations.slice(0, 3).map((variation) => (
                              <span key={variation.id} className="badge-center rounded-md bg-gray-50 px-1.5 py-0.5 text-[11px] text-gray-500 dark:bg-zinc-700 dark:text-gray-300">
                                {variation.name || "پیش‌فرض"} • {formatMoney(variation.final_price)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <Button
                        variant="primary"
                        className="shrink-0 px-3 py-2 text-xs"
                        onClick={(event) => {
                          // کلیک روی دکمه نباید دوباره onClick ردیف را هم اجرا کند
                          event.stopPropagation();
                          onAddToCart(product);
                        }}
                      >
                        افزودن
                      </Button>
                    </div>
                  ))}
                </div>
              </AdminListWithScrollbarRail>
            </div>
          )}
      </div>
    )}
    {!searching && search.trim() && results.length === 0 && (
      <div className="absolute inset-x-0 top-full z-40 mt-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-400 shadow-lg dark:border-white/10 dark:bg-zinc-900">
        {t("admin.posNoResults")}
      </div>
    )}
    </>
  );
}
