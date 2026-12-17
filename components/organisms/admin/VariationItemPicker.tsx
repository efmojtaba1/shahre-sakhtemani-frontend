"use client";

import { useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { usePosProductSearch } from "@/hooks/queries/use-pos";
import type { PosProductVariation } from "@/types/pos";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatAmountInputValue, formatIntegerDigits } from "@/lib/i18n/format";
import { applyNumericDigitDisplay, parseUnitPrice } from "./admin-pos/pos-format";

export interface PickedItem {
  product_variation_id: number;
  label: string;
  quantity: number;
  unit_price: number;
}

const FIELD_CLASS =
  "h-[38px] w-full rounded-xl border border-gray-200 bg-white px-2 text-center text-sm text-zinc-700 outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/10 dark:bg-zinc-800 dark:text-white";
const STEP_BUTTON_CLASS =
  "flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base leading-none text-zinc-600 transition hover:border-orange-300/60 hover:text-orange-400 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-300";

/**
 * سبد اقلام فاکتور خرید — همان چیدمان و کنترل‌های سبد فاکتور فروش (POS):
 * جستجوی محصول، جدول ردیف‌ها با بهای خرید/تعداد/جمع، و نوار جمع در پایین.
 */
export function VariationItemPicker({
  items,
  onChange,
}: {
  items: PickedItem[];
  onChange: (items: PickedItem[]) => void;
}) {
  const { formatMoney, formatMoneyNoUnit, unitLabel } = useCurrency();
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({});
  const [qtyDrafts, setQtyDrafts] = useState<Record<number, string>>({});
  const { data: products = [] } = usePosProductSearch(query);

  const addVariation = (variation: PosProductVariation, productName: string) => {
    const label = `${productName}${variation.name ? ` — ${variation.name}` : ""}`;
    const existing = items.find((i) => i.product_variation_id === variation.id);
    if (existing) {
      onChange(
        items.map((i) =>
          i.product_variation_id === variation.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        )
      );
    } else {
      onChange([
        ...items,
        {
          product_variation_id: variation.id,
          label,
          quantity: 1,
          unit_price: variation.final_price,
        },
      ]);
    }
    setQuery("");
  };

  const updateItem = (idx: number, patch: Partial<PickedItem>) => {
    onChange(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeItem = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {/* جستجوی محصول */}
      <div className="relative shrink-0 px-3 pt-3">
        <div className="flex h-10 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 dark:border-white/10 dark:bg-zinc-800">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی محصول (نام / بارکد / SKU)…"
            className="min-w-0 flex-1 bg-transparent text-sm text-zinc-700 outline-none placeholder:text-gray-400 dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="shrink-0 rounded-md p-0.5 text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
              aria-label="پاک کردن جستجو"
            >
              <Icon name="x-mark" className="h-4 w-4" />
            </button>
          )}
        </div>
        {query.trim() && products.length > 0 && (
          <div className="scrollbar-ghost absolute inset-x-3 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-zinc-800">
            {products.map((product) =>
              product.variations
                .filter((v) => v.is_active)
                .map((variation) => (
                  <button
                    key={variation.id}
                    type="button"
                    onClick={() => addVariation(variation, product.name)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start transition hover:bg-orange-50 dark:hover:bg-white/5"
                  >
                    <span className="min-w-0 truncate font-dana-medium text-sm text-zinc-800 dark:text-white">
                      {product.name}
                      {variation.name ? ` — ${variation.name}` : ""}
                    </span>
                    <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
                      {formatMoney(variation.final_price)} · موجودی{" "}
                      {formatIntegerDigits(variation.quantity, locale)}
                    </span>
                  </button>
                ))
            )}
          </div>
        )}
      </div>

      {/* سبد اقلام */}
      <div className="admin-list-scroller-hidden mt-2 flex min-h-0 flex-1 flex-col overflow-x-auto overflow-y-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm font-dana">
          <colgroup>
            <col className="w-[44px]" />
            <col />
            <col className="w-[144px]" />
            <col className="w-[150px]" />
            <col className="w-[130px]" />
            <col className="w-[44px]" />
          </colgroup>
          <thead>
            <tr>
              {[
                "ردیف",
                "کالا",
                "بهای خرید",
                "تعداد",
                `جمع ( ${unitLabel ?? ""} )`,
                "",
              ].map((heading, index) => (
                <th
                  key={`${heading}-${index}`}
                  className={`admin-table-sticky-th sticky top-0 z-20 bg-gray-50 px-3 py-2.5 align-middle font-dana-medium whitespace-nowrap text-zinc-600 dark:bg-zinc-800 dark:text-gray-300 ${index === 1 ? "text-start" : "text-center"}`}
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-8 text-center font-dana text-sm text-gray-400"
                >
                  هنوز قلمی به سبد اضافه نشده است.
                </td>
              </tr>
            ) : (
              items.map((item, index) => (
                <tr
                  key={item.product_variation_id}
                  className="border-t border-gray-100 dark:border-white/10"
                >
                  <td className="px-3 py-2.5 text-center align-middle text-sm text-gray-500">
                    {formatIntegerDigits(index + 1, locale)}
                  </td>
                  <td className="min-w-0 px-2 py-2.5 align-middle">
                    <span
                      className="block max-w-full truncate font-dana-medium text-zinc-700 dark:text-white"
                      title={item.label}
                    >
                      {item.label}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center align-middle">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={
                        amountDrafts[`price:${item.product_variation_id}`] ??
                        formatAmountInputValue(item.unit_price, locale, false)
                      }
                      onChange={(e) => {
                        const display = applyNumericDigitDisplay(e.currentTarget, locale, true);
                        setAmountDrafts((d) => ({
                          ...d,
                          [`price:${item.product_variation_id}`]: display,
                        }));
                        updateItem(index, { unit_price: parseUnitPrice(display) });
                      }}
                      onBlur={() =>
                        setAmountDrafts((d) => {
                          const next = { ...d };
                          delete next[`price:${item.product_variation_id}`];
                          return next;
                        })
                      }
                      aria-label="بهای خرید"
                      className={FIELD_CLASS}
                    />
                  </td>
                  <td className="px-1.5 py-2.5 text-center align-middle">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateItem(index, { quantity: item.quantity + 1 })}
                        aria-label="افزایش تعداد"
                        className={STEP_BUTTON_CLASS}
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={2} aria-hidden="true">
                          <path d="M12 20v-8m0 0V4m0 8h8m-8 0H4" />
                        </svg>
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        value={qtyDrafts[item.product_variation_id] ?? formatIntegerDigits(item.quantity, locale)}
                        onChange={(e) => {
                          const display = applyNumericDigitDisplay(e.currentTarget, locale, false);
                          setQtyDrafts((d) => ({ ...d, [item.product_variation_id]: display }));
                          updateItem(index, { quantity: Math.max(1, parseUnitPrice(display)) });
                        }}
                        onBlur={() =>
                          setQtyDrafts((d) => {
                            const next = { ...d };
                            delete next[item.product_variation_id];
                            return next;
                          })
                        }
                        aria-label="تعداد"
                        className="h-[38px] w-12 shrink-0 rounded-xl border border-gray-200 bg-white px-0.5 text-center text-sm font-dana-demibold tabular-nums text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (item.quantity <= 1) {
                            removeItem(index);
                            return;
                          }
                          updateItem(index, { quantity: item.quantity - 1 });
                        }}
                        aria-label="کاهش تعداد"
                        className={STEP_BUTTON_CLASS}
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={2} aria-hidden="true">
                          <path d="M20 12H4" />
                        </svg>
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-center align-middle font-dana-demibold text-sm text-zinc-700 dark:text-white">
                    {formatMoneyNoUnit(item.unit_price * item.quantity)}
                  </td>
                  <td className="px-3 py-2.5 text-center align-middle">
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="text-red-400 transition hover:text-red-600"
                      aria-label="حذف این قلم"
                      title="حذف این قلم"
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* نوار جمع — مثل بخش خلاصه فاکتور فروش */}
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-gray-100 px-3 py-2.5 dark:border-white/10 sm:grid-cols-3">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          اقلام: {formatIntegerDigits(items.length, locale)}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          تعداد کل: {formatIntegerDigits(totalQty, locale)}
        </span>
        <span className="text-end text-sm font-dana-demibold text-zinc-800 dark:text-white sm:col-span-1 col-span-2">
          مبلغ کل: <span className="tabular-nums">{formatMoney(totalPrice)}</span>
        </span>
      </div>
    </div>
  );
}
