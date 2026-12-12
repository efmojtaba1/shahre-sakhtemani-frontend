"use client";

import { toast } from "react-toastify";
import { Icon } from "@/components/atoms/Icon";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { clearPosDiscountPercent, switchPosDiscountType } from "@/lib/pos-discount";
import { formatAmountInputValue, formatIntegerDigits } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";
import type { PosCartItem } from "@/types/pos";
import { applyNumericDigitDisplay, parseUnitPrice } from "./pos-format";

export interface PosCartTableProps {
  cart: PosCartItem[];
  /** پیش‌نویس نمایشی فیلدهای مبلغ (key: price:ID یا discount:ID) */
  amountDrafts: Record<string, string>;
  /** پیش‌نویس نمایشی فیلد تعداد */
  qtyDrafts: Record<number, string>;
  locale: LocaleCode;
  unitLabel: string | null;
  t: (key: string) => string;
  formatMoneyNoUnit: (amount: number) => string;
  onOpenProductInfo: (item: PosCartItem) => void;
  onUpdateItem: (variationId: number, patch: Partial<PosCartItem>) => void;
  onQtyInput: (item: PosCartItem, input: HTMLInputElement) => void;
  onCommitQty: (item: PosCartItem) => void;
  onRemoveItem: (variationId: number) => void;
  onAmountDraft: (key: string, value: string | undefined) => void;
}

/** جدول اقلام سبد POS: قیمت/تعداد/تخفیف قابل ویرایش + حذف ردیف */
export function PosCartTable({
  cart,
  amountDrafts,
  qtyDrafts,
  locale,
  unitLabel,
  t,
  formatMoneyNoUnit,
  onOpenProductInfo,
  onUpdateItem,
  onQtyInput,
  onCommitQty,
  onRemoveItem,
  onAmountDraft,
}: PosCartTableProps) {
  return (
      <div className="admin-list-scroller-hidden flex-1 overflow-x-auto overflow-y-auto">
        <table className="w-full min-w-[760px] border-collapse text-sm font-dana">
          <colgroup>
            <col className="w-[44px]" />
            <col className="max-lg:w-[160px]" />
            <col className="w-[120px]" />
            <col className="w-[144px]" />
            <col className="w-[110px] max-lg:w-[110px]" />
            <col
              className={
                cart.some((item) => item.discountType === "amount")
                  ? "w-[110px] max-lg:w-[276px]"
                  : "w-[110px] max-lg:w-[136px]"
              }
            />
            <col className="w-[130px]" />
            <col className="w-[40px]" />
          </colgroup>
          <thead>
            <tr>
              {["ردیف", t("admin.orderItemName"), t("admin.posPrice"), t("admin.posQty"), "نوع تخفیف", t("admin.posDiscount"), `${t("admin.posTotal")} ( ${unitLabel} )`, ""].map((heading, index) => (
                <th
                  key={`${heading}-${index}`}
                  className={`admin-table-sticky-th sticky top-0 z-20 bg-gray-50 px-3 py-2.5 ${index === 1 ? "text-start" : "text-center"} align-middle font-dana-medium whitespace-nowrap text-zinc-600 dark:bg-zinc-800 dark:text-gray-300${index === 0 ? " rounded-tr-[15px]" : ""}${index === 7 ? " rounded-tl-[15px]" : ""}`}
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cart.length === 0 ? null : (
              cart.map((item, index) => (
                <tr key={item.variationId} className="border-t border-gray-100 dark:border-white/10">
                  <td className="px-3 py-2.5 text-center align-middle text-sm text-gray-500">{formatIntegerDigits(index + 1, locale)}</td>
                  <td className="min-w-0 px-2 py-2.5 align-middle text-zinc-700 dark:text-white">
                    {/* موبایل: نام یک‌خطی؛ خط تنوع/موجودی فقط دسکتاپ — کلیک روی نام: مودال اطلاعات محصول */}
                    <button
                      type="button"
                      onClick={() => onOpenProductInfo(item)}
                      title={item.name}
                      className="block max-w-full cursor-pointer truncate text-start font-dana-medium transition hover:text-orange-500 dark:hover:text-orange-300"
                    >
                      {item.name}
                    </button>
                    <span className="block truncate text-xs text-gray-400 max-lg:hidden">
                      {item.variationName || "تنوع پیش‌فرض"} • موجودی: {formatIntegerDigits(item.maxQty, locale)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center align-middle">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={amountDrafts[`price:${item.variationId}`] ?? formatAmountInputValue(item.unitPrice, locale, false)}
                      onChange={(e) => {
                        const display = applyNumericDigitDisplay(e.currentTarget, locale, true);
                        onAmountDraft(`price:${item.variationId}`, display);
                        onUpdateItem(item.variationId, { unitPrice: parseUnitPrice(display) });
                      }}
                      onBlur={() => onAmountDraft(`price:${item.variationId}`, undefined)}
                      aria-label={t("admin.posPrice")}
                      className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-2 text-center text-sm dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                    />
                  </td>
                  <td className="px-1.5 py-2.5 text-center align-middle">
                    {/* استپر تعداد: + و − در دو سمت فیلد ورود دستی — مربعی و هم‌قد فیلدهای کناری (۳۸×۳۸)؛
                        عرض ستون ۱۴۴px تا فیلد له نشود (له‌شدن = چسبیدن عدد به لبه در RTL) */}
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.qty >= item.maxQty) {
                            toast.error(`${t("admin.posInsufficientStock")} — ${item.name}`);
                            return;
                          }
                          onUpdateItem(item.variationId, { qty: item.qty + 1 });
                        }}
                        aria-label="افزایش تعداد"
                        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base leading-none text-zinc-600 transition hover:border-orange-300/60 hover:text-orange-400 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-300"
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={2} aria-hidden="true">
                          <path d="M12 20v-8m0 0V4m0 8h8m-8 0H4" />
                        </svg>
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        value={qtyDrafts[item.variationId] ?? formatIntegerDigits(item.qty, locale)}
                        onChange={(e) => onQtyInput(item, e.currentTarget)}
                        onBlur={() => onCommitQty(item)}
                        aria-label={t("admin.posQty")}
                        className="h-[38px] w-12 shrink-0 rounded-xl border border-gray-200 bg-white px-0.5 text-center text-sm font-dana-demibold tabular-nums text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (item.qty <= 1) {
                            onRemoveItem(item.variationId);
                            return;
                          }
                          onUpdateItem(item.variationId, { qty: item.qty - 1 });
                        }}
                        aria-label="کاهش تعداد"
                        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base leading-none text-zinc-600 transition hover:border-orange-300/60 hover:text-orange-400 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-300"
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={2} aria-hidden="true">
                          <path d="M20 12H4" />
                        </svg>
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-center align-middle">
                    <SelectMenu
                      value={item.discountType}
                      ariaLabel="نوع تخفیف"
                      className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-1.5 text-center text-sm dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                      options={[
                        { value: "amount", label: t("admin.flashSale.typeFixed") },
                        { value: "percent", label: t("admin.flashSale.typePercent") },
                      ]}
                      onChange={(nextType) => {
                        const rowTotal = item.unitPrice * item.qty;
                        // درصد اصلی در state (فیلد مخفی) نگه داشته می‌شود؛
                        // برگشت به درصدی همان درصد را برمی‌گرداند، بدون بازمحاسبه
                        const next = switchPosDiscountType(
                          item,
                          nextType as "amount" | "percent",
                          rowTotal
                        );
                        onUpdateItem(item.variationId, {
                          discountType: next.discountType,
                          discount: Math.max(0, Math.round(next.discount)),
                          discountPercent: next.discountPercent,
                        });
                      }}
                    />
                  </td>
                  <td className="px-3 py-2.5 text-center align-middle">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={amountDrafts[`discount:${item.variationId}`] ?? formatAmountInputValue(item.discount, locale, true)}
                      onChange={(e) => {
                        const display = applyNumericDigitDisplay(e.currentTarget, locale, true);
                        onAmountDraft(`discount:${item.variationId}`, display);
                        const parsed = parseUnitPrice(display);
                        const maxDiscount =
                          item.discountType === "percent"
                            ? 100
                            : item.unitPrice * item.qty;
                        onUpdateItem(item.variationId, {
                          discount: Math.min(parsed, maxDiscount),
                          // ورودی دستی کاربر — درصد منبع قبلی دیگر معتبر نیست
                          ...clearPosDiscountPercent(),
                        });
                      }}
                      onBlur={() => onAmountDraft(`discount:${item.variationId}`, undefined)}
                      aria-label={t("admin.posDiscount")}
                      placeholder=""
                      className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-2 text-center text-sm dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-center align-middle font-dana-demibold text-sm text-zinc-700 dark:text-white">
                    {formatMoneyNoUnit(item.unitPrice * item.qty - (item.discountType === "percent" ? (item.unitPrice * item.qty * Math.min(item.discount, 100)) / 100 : Math.min(item.discount, item.unitPrice * item.qty)))}
                  </td>
                  <td className="px-3 py-2.5 text-center align-middle">
                    <button type="button" onClick={() => onRemoveItem(item.variationId)} className="text-red-400 transition hover:text-red-600" aria-label={t("admin.posRemove")}>
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
  );
}
