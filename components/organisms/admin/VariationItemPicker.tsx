"use client";

import { useState } from "react";
import { usePosProductSearch } from "@/hooks/queries/use-pos";
import type { PosProductVariation } from "@/types/pos";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  ensureDigitsForLocale,
  formatIntegerDigits,
  normalizeAmountDigits,
} from "@/lib/i18n/format";

export interface PickedItem {
  product_variation_id: number;
  label: string;
  quantity: number;
  unit_price: number;
}

const NUM_INPUT_CLASS =
  "w-full rounded-lg border border-gray-200 bg-white px-2 py-1 text-center text-xs tabular-nums outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-zinc-600 dark:bg-zinc-900 dark:text-white";

/**
 * سبد اقلام سفارش خرید (سبک صندوق فروش): جستجوی محصول POS + جدول سبد با
 * تعداد/بهای واحد هر قلم و جمع کل در پایین.
 */
export function VariationItemPicker({
  items,
  onChange,
}: {
  items: PickedItem[];
  onChange: (items: PickedItem[]) => void;
}) {
  const { formatMoney } = useCurrency();
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const { data: products = [] } = usePosProductSearch(query);

  const addVariation = (variation: PosProductVariation, productName: string) => {
    if (items.some((i) => i.product_variation_id === variation.id)) return;
    onChange([
      ...items,
      {
        product_variation_id: variation.id,
        label: `${productName}${variation.name ? ` — ${variation.name}` : ""}`,
        quantity: 1,
        unit_price: variation.final_price,
      },
    ]);
    setQuery("");
  };

  const updateItem = (idx: number, patch: Partial<PickedItem>) => {
    onChange(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  /** ورودی عددی فارسی/لاتین → عدد لاتین (state همیشه لاتین است) */
  const digits = (text: string, min: number) =>
    Math.max(min, Number(normalizeAmountDigits(text).replace(/\D/g, "")) || min);

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجوی محصول (نام / بارکد / SKU)…"
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
        />
        {query.trim() && products.length > 0 && (
          <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
            {products.map((product) =>
              product.variations
                .filter((v) => v.is_active)
                .map((variation) => (
                  <button
                    key={variation.id}
                    type="button"
                    onClick={() => addVariation(variation, product.name)}
                    className="flex w-full items-center justify-between gap-2 border-b border-gray-100 px-3 py-2 text-start text-xs last:border-0 hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-zinc-700"
                  >
                    <span className="min-w-0 truncate font-dana text-zinc-700 dark:text-white">
                      {product.name}
                      {variation.name ? ` — ${variation.name}` : ""}
                    </span>
                    <span dir="ltr" className="shrink-0 text-zinc-500">
                      {formatMoney(variation.final_price)} · موجودی{" "}
                      {formatIntegerDigits(variation.quantity, locale)}
                    </span>
                  </button>
                ))
            )}
          </div>
        )}
      </div>

      <div className="min-w-0 overflow-x-auto rounded-xl border border-gray-200 dark:border-zinc-700">
        <table className="w-full min-w-[34rem] table-fixed border-collapse text-xs">
          <thead>
            <tr className="bg-gray-50 text-zinc-600 dark:bg-zinc-900 dark:text-gray-300">
              <th className="w-10 px-2 py-2 font-dana-medium">#</th>
              <th className="px-2 py-2 text-start font-dana-medium">کالا</th>
              <th className="w-20 px-2 py-2 font-dana-medium">تعداد</th>
              <th className="w-28 px-2 py-2 font-dana-medium">بهای واحد</th>
              <th className="w-28 px-2 py-2 font-dana-medium">جمع</th>
              <th className="w-12 px-2 py-2" aria-label="حذف" />
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-6 text-center font-dana text-zinc-400 dark:text-gray-500"
                >
                  هنوز قلمی به سبد اضافه نشده است.
                </td>
              </tr>
            ) : (
              items.map((item, idx) => (
                <tr
                  key={item.product_variation_id}
                  className="border-t border-gray-100 dark:border-zinc-700"
                >
                  <td className="px-2 py-1.5 text-center text-zinc-400">
                    {formatIntegerDigits(idx + 1, locale)}
                  </td>
                  <td className="min-w-0 px-2 py-1.5">
                    <span
                      className="block truncate font-dana text-zinc-700 dark:text-white"
                      title={item.label}
                    >
                      {item.label}
                    </span>
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={ensureDigitsForLocale(String(item.quantity), locale)}
                      onChange={(e) =>
                        updateItem(idx, { quantity: digits(e.target.value, 1) })
                      }
                      className={NUM_INPUT_CLASS}
                      aria-label="تعداد"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={ensureDigitsForLocale(String(item.unit_price), locale)}
                      onChange={(e) =>
                        updateItem(idx, { unit_price: digits(e.target.value, 0) })
                      }
                      className={NUM_INPUT_CLASS}
                      aria-label="بهای واحد"
                    />
                  </td>
                  <td className="px-2 py-1.5 text-center tabular-nums text-zinc-600 dark:text-gray-300">
                    {formatMoney(item.quantity * item.unit_price)}
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => onChange(items.filter((_, i) => i !== idx))}
                      className="rounded-md px-1.5 py-1 text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                      aria-label="حذف این قلم"
                      title="حذف این قلم"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="border-t border-gray-200 bg-gray-50 font-dana-medium dark:border-zinc-700 dark:bg-zinc-900">
              <td colSpan={2} className="px-3 py-2 text-zinc-600 dark:text-gray-300">
                {formatIntegerDigits(items.length, locale)} قلم ·{" "}
                {formatIntegerDigits(totalQty, locale)} عدد
              </td>
              <td colSpan={2} className="px-3 py-2 text-end text-zinc-500 dark:text-gray-400">
                مبلغ کل
              </td>
              <td
                colSpan={2}
                className="px-3 py-2 text-center tabular-nums text-zinc-800 dark:text-white"
              >
                {formatMoney(totalPrice)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
