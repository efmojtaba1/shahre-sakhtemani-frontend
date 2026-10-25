"use client";

import { useState } from "react";
import { usePosProductSearch } from "@/hooks/queries/use-pos";
import type { PosProductVariation } from "@/types/pos";
import { useCurrency } from "@/components/providers/CurrencyProvider";

export interface PickedItem {
  product_variation_id: number;
  label: string;
  quantity: number;
  unit_price: number;
}

/**
 * انتخاب‌گر قلم محصول (تنوع) برای فرم‌های پیش‌فاکتور و سفارش خرید
 * از جستجوی محصول POS استفاده می‌کند (بارکد / SKU / نام)
 */
export function VariationItemPicker({
  items,
  onChange,
}: {
  items: PickedItem[];
  onChange: (items: PickedItem[]) => void;
}) {
  const { formatMoney } = useCurrency();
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

  return (
    <div className="flex flex-col gap-3">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="جستجوی محصول (نام / بارکد / SKU)…"
        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
      />

      {query.trim() && products.length > 0 && (
        <div className="max-h-44 overflow-y-auto rounded-xl border border-gray-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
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
                  <span className="font-dana text-zinc-700 dark:text-white">
                    {product.name}
                    {variation.name ? ` — ${variation.name}` : ""}
                  </span>
                  <span dir="ltr" className="shrink-0 text-zinc-500">
                    {formatMoney(variation.final_price)} · موجودی {variation.quantity}
                  </span>
                </button>
              ))
          )}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-col gap-2">
          {items.map((item, idx) => (
            <div
              key={item.product_variation_id}
              className="flex flex-wrap items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs dark:bg-zinc-900"
            >
              <span className="flex-1 font-dana text-zinc-700 dark:text-white">
                {item.label}
              </span>
              <label className="flex items-center gap-1">
                تعداد
                <input
                  type="number"
                  dir="ltr"
                  min={1}
                  value={item.quantity}
                  onChange={(e) =>
                    updateItem(idx, { quantity: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-20 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center dark:border-zinc-600 dark:bg-zinc-800 dark:text-white"
                />
              </label>
              <label className="flex items-center gap-1">
                بهای واحد
                <input
                  type="number"
                  dir="ltr"
                  min={0}
                  value={item.unit_price}
                  onChange={(e) =>
                    updateItem(idx, { unit_price: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-28 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center dark:border-zinc-600 dark:bg-zinc-800 dark:text-white"
                />
              </label>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="rounded-lg bg-red-50 px-2 py-1 font-dana text-red-500 hover:bg-red-100 dark:bg-red-500/10"
              >
                حذف
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
