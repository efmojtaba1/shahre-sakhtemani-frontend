"use client";

import { Button } from "@/components/atoms/Button";
import { Icon } from "@/components/atoms/Icon";
import { numberToPersianWords } from "@/lib/persian-words";
import type { PosPaymentMethod } from "@/types/pos";
import { PAYMENT_METHODS } from "./pos-types";

export interface PosCashRemainderModalProps {
  /** مبلغ باقی‌مانده‌ای که باید روش دریافتش انتخاب شود */
  amount: number;
  methods: PosPaymentMethod[];
  onCancel: () => void;
  onConfirm: (method: PosPaymentMethod) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  formatMoney: (amount: number) => string;
}

/** مودال دریافت وجه باقی‌مانده — بالاتر از مودال ثبت فروش */
export function PosCashRemainderModal({
  amount,
  methods,
  onCancel,
  onConfirm,
  t,
  formatMoney,
}: PosCashRemainderModalProps) {
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-zinc-900">
        <div className="mb-4 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
            <Icon name="pos-terminal" viewBox="0 0 512 450" className="h-7 w-7 text-amber-700 dark:text-amber-400" />
          </div>
          <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
            {t("admin.posCashRemainderTitle")}
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-300">
            {t("admin.posCashRemainderBody", {
              amount: formatMoney(amount),
              words: numberToPersianWords(amount) ?? "",
            })}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            variant="outline"
            className="flex-1 whitespace-nowrap"
            onClick={onCancel}
          >
            {t("common.cancel")}
          </Button>
          {methods.map((method) => (
            <Button
              key={method}
              variant="primary"
              className="min-w-[7.5rem] flex-1 whitespace-nowrap"
              onClick={() => onConfirm(method)}
            >
              {t(
                PAYMENT_METHODS.find((m) => m.value === method)?.labelKey ??
                  "admin.posMethodCash"
              )}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
