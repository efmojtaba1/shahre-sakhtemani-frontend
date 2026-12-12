"use client";

import type { RefObject } from "react";
import { Button } from "@/components/atoms/Button";
import type { PosOrder } from "@/types/pos";

export interface PosSuccessModalProps {
  open: boolean;
  order: PosOrder | null;
  /** فاکتور ویرایش شده بود (پیام و ردیف‌های خلاصه متفاوت‌اند) */
  wasEdit: boolean;
  /** مبلغ پرداخت‌شده قبل از ویرایش — فقط در حالت ویرایش */
  paidBeforeEdit: number | null;
  /** ref گفت‌وگو در والد می‌ماند چون مدیریت فوکوس آنجاست */
  dialogRef: RefObject<HTMLDivElement | null>;
  onPrint: (order: PosOrder) => void;
  onNewSale: () => void;
  t: (key: string) => string;
  formatMoney: (amount: number) => string;
}

/** مودال موفقیت ثبت/ویرایش فاکتور POS */
export function PosSuccessModal({
  open,
  order,
  wasEdit,
  paidBeforeEdit,
  dialogRef,
  onPrint,
  onNewSale,
  t,
  formatMoney,
}: PosSuccessModalProps) {
  if (!open || !order) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 outline-none backdrop-blur-[1px]"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-zinc-900">
        <div className="mb-4 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
            <svg
              className="h-7 w-7 text-green-600 dark:text-green-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
            {t(
              wasEdit
                ? "admin.posEditSuccessMessage"
                : "admin.posSuccessMessage"
            )}
          </h3>
          <p className="mt-1 text-sm text-gray-400">
            {t("admin.posInvoice")}: {order.order_number}
          </p>
        </div>
        <div className="mb-4 flex flex-col gap-1 rounded-2xl bg-gray-50 p-3 text-sm dark:bg-zinc-800/60">
          {!wasEdit && (
            <div className="flex justify-between">
              <span className="text-gray-500 dark:text-gray-300">
                {t("admin.posFinal")}
              </span>
              <span className="font-dana-demibold">
                {formatMoney(order.final_amount)}
              </span>
            </div>
          )}
          {wasEdit && paidBeforeEdit !== null && (
            <div className="flex justify-between">
              <span className="text-gray-500 dark:text-gray-300">
                {t("admin.posPaidBeforeEdit")}
              </span>
              <span className="font-dana-demibold">
                {formatMoney(paidBeforeEdit)}
              </span>
            </div>
          )}
          {wasEdit &&
          order.due_amount > 0 ? (
            <div className="flex justify-between">
              <span className="text-gray-500 dark:text-gray-300">
                {t("admin.posDueFromCustomer")}
              </span>
              <span className="font-dana-demibold text-amber-700 dark:text-amber-400">
                {formatMoney(order.due_amount)}
              </span>
            </div>
          ) : wasEdit &&
          paidBeforeEdit !== null &&
          paidBeforeEdit > order.final_amount ? (
            <div className="flex justify-between">
              <span className="text-gray-500 dark:text-gray-300">
                {t("admin.posOverpayment")}
              </span>
              <span className="font-dana-demibold text-red-600 dark:text-red-400">
                {formatMoney(paidBeforeEdit - order.final_amount)}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span className="text-gray-500 dark:text-gray-300">
              {t(
                wasEdit
                  ? "admin.posPaidAfterEdit"
                  : "admin.posPaid"
              )}
            </span>
            <span className="font-dana-demibold text-green-600 dark:text-green-400">
              {formatMoney(order.paid_amount)}
            </span>
          </div>
          {!wasEdit && order.due_amount > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-500 dark:text-gray-300">
                {t("admin.posDue")}
              </span>
              <span className="font-dana-demibold text-amber-700 dark:text-amber-400">
                {formatMoney(order.due_amount)}
              </span>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1 whitespace-nowrap"
            onClick={() => onPrint(order)}
          >
            {t("admin.posPrintInvoice")}
          </Button>
          <Button
            variant="primary"
            className="flex-1 whitespace-nowrap"
            onClick={onNewSale}
          >
            {t("admin.posSuccessNewSale")}
          </Button>
        </div>
      </div>
    </div>
  );
}
