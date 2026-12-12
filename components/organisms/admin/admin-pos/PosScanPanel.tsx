"use client";

import { Icon } from "@/components/atoms/Icon";
import { formatAmountDigits } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";
import type { PosCartItem } from "@/types/pos";
import type { PosCartTotals } from "./PosFormSections";

export interface PosScanPanelProps {
  cart: PosCartItem[];
  cartTotals: PosCartTotals;
  onChangeQty: (variationId: number, delta: 1 | -1) => void;
  onClose: () => void;
  locale: LocaleCode;
  t: (key: string) => string;
  formatMoney: (amount: number) => string;
}

/** پنل اسکن پیوسته: لیست زندهٔ اقلام سبد + جمع‌بندی + دکمه پایان اسکن */
export function PosScanPanel({
  cart,
  cartTotals,
  onChangeQty,
  onClose,
  locale,
  t,
  formatMoney,
}: PosScanPanelProps) {
  return (
              <div className="flex min-h-0 flex-1 flex-col">
                <p className="shrink-0 px-4 pb-1.5 pt-2 text-center font-dana-demibold text-xs text-white/90">
                  {t("admin.posScanCartTitle")}
                </p>
                {/* لیست زندهٔ اقلام — با هر اسکن همین‌جا دیده می‌شود (بج تعداد بالای صفحه است) */}
                <div className="min-h-0 flex-1 overflow-y-auto px-2">
                  {cart.length === 0 ? (
                    <p className="px-2 py-5 text-center text-xs font-dana text-gray-500">
                      {t("admin.posScanCartEmpty")}
                    </p>
                  ) : (
                    cart.map((item) => (
                      <div
                        key={item.variationId}
                        className="flex items-center justify-between gap-3 border-b border-white/5 px-2 py-2 last:border-b-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-dana text-white">
                            {item.name}
                          </p>
                          {item.variationName ? (
                            <p className="truncate text-[11px] font-dana text-gray-400">
                              {item.variationName}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {/* استپر تعداد: دو مربع گرد اطراف تعداد — راست افزایش، چپ کاهش */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onChangeQty(item.variationId, 1)}
                              aria-label="افزایش تعداد"
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 active:bg-white/25"
                            >
                              <Icon name="plus" className="h-4 w-4" />
                            </button>
                            <span className="badge-center rounded-full bg-white/10 px-2.5 py-1 text-sm font-dana text-white">
                              {formatAmountDigits(item.qty, locale)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onChangeQty(item.variationId, -1)}
                              aria-label="کاهش تعداد"
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 active:bg-white/25"
                            >
                              <Icon name="minus" className="h-4 w-4" />
                            </button>
                          </div>
                          <span className="min-w-[5.5rem] text-end text-xs font-dana tabular-nums text-gray-200">
                            {formatMoney(item.unitPrice * item.qty)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                {/* جمع‌بندی + پایان اسکن */}
                <div className="shrink-0 space-y-1.5 border-t border-white/10 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2.5">
                  <div className="flex justify-between text-xs font-dana text-gray-400">
                    <span>جمع کل</span>
                    <span>{formatMoney(cartTotals.subtotal)}</span>
                  </div>
                  {cartTotals.taxRate > 0 && cartTotals.tax > 0 && (
                    <div className="flex justify-between text-xs font-dana text-gray-400">
                      <span>
                        {t("admin.posTax")} ({formatAmountDigits(cartTotals.taxRate, locale)}%)
                      </span>
                      <span>{formatMoney(cartTotals.tax)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-dana-demibold text-sm text-white">
                    <span>قابل پرداخت</span>
                    <span>{formatMoney(cartTotals.payable)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-dana-demibold text-white transition-colors hover:bg-orange-600"
                  >
                    {t("admin.posScanFinish")}
                  </button>
                </div>
              </div>
  );
}
