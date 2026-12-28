"use client";

import { Icon } from "@/components/atoms/Icon";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import type { PurchaseOrderRow } from "@/types/admin-accounting";

/** بج وضعیت فاکتور خرید */
export const PURCHASE_STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  draft: { label: "پیش‌نویس", cls: "bg-gray-50 text-gray-500 dark:bg-zinc-700 dark:text-gray-300" },
  approved: { label: "تأییدشده", cls: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  received: { label: "دریافت‌شده", cls: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300" },
  partial: { label: "دریافت جزئی", cls: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" },
  cancelled: { label: "ابطال‌شده", cls: "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300" },
};

export interface PurchaseInvoicesModalProps {
  open: boolean;
  onClose: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  invoices: PurchaseOrderRow[];
  t: (key: string) => string;
  formatMoney: (amount: number) => string;
  formatDateTime: (value: string | Date) => string;
  /** مشاهدهٔ جزئیات فاکتور */
  onView?: (order: PurchaseOrderRow) => void;
  /** ویرایش فاکتور پیش‌نویس */
  onEdit?: (order: PurchaseOrderRow) => void;
  /** چاپ فاکتور */
  onPrint?: (order: PurchaseOrderRow) => void;
}

/**
 * مودال «فاکتورهای امروز» فرم ثبت فاکتور خرید - همان پوستهٔ مودال POS
 * با ردیف‌های فاکتور خرید (شمارهٔ خرید، همکار، زمان، مبلغ و وضعیت).
 */
export function PurchaseInvoicesModal({
  open,
  onClose,
  search,
  onSearchChange,
  invoices,
  t,
  formatMoney,
  formatDateTime,
  onView,
  onEdit,
  onPrint,
}: PurchaseInvoicesModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px] print:hidden">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
          <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
            {t("admin.posRecentSales")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
            aria-label={t("common.close")}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="border-b border-gray-100 px-5 py-3 dark:border-white/10">
          <AdminPanelSearchBar
            value={search}
            onChange={onSearchChange}
            placeholder={t("admin.posInvoicesSearch")}
            inputClassName="font-dana"
          />
        </div>
        <div className="pos-invoices-scrollbar flex-1 overflow-y-auto px-5 pb-1 pt-1">
          <div className="py-4">
            {invoices.length === 0 && (
              <p className="py-8 text-center text-sm text-gray-400">
                {search.trim() ? t("admin.posInvoicesSearchEmpty") : t("admin.posInvoicesEmpty")}
              </p>
            )}
            <div className="flex flex-col gap-2">
              {invoices.map((order) => {
                const badge = PURCHASE_STATUS_BADGES[order.status] ?? {
                  label: order.status,
                  cls: "bg-gray-50 text-gray-500 dark:bg-zinc-700 dark:text-gray-300",
                };
                return (
                  // ردیف جدولی: مشخصات | مبلغ | بج وضعیت | عملیات (هر گروه در ستون خودش)
                  <div
                    key={order.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 rounded-xl border border-gray-100 px-4 py-3 text-right transition hover:border-orange-200 sm:grid-cols-[minmax(0,1fr)_7rem_6.5rem_7rem] dark:border-white/10 dark:hover:border-orange-300/30"
                  >
                    <div className="min-w-0">
                      <span className="block truncate text-sm font-dana-medium text-zinc-700 dark:text-white">
                        {order.purchase_number}
                      </span>
                      <span className="block truncate text-xs text-gray-400">
                        {order.party?.name ?? order.supplier?.name ?? "همکار بدون نام"}
                        {" • "}
                        {formatDateTime(order.created_at)}
                      </span>
                    </div>
                    {/* مبلغ */}
                    <span className="justify-self-end whitespace-nowrap text-sm font-dana-demibold text-zinc-700 sm:justify-self-center dark:text-white">
                      {formatMoney(order.total_amount)}
                    </span>
                    {/* بج وضعیت */}
                    <span className="justify-self-start sm:justify-self-center">
                      <span className={`badge-center rounded-md px-1.5 py-0.5 text-[11px] ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </span>
                    {/* عملیات: چپ چین؛ ستون مبلغ دست نمی خورد */}
                    <div className="flex items-center gap-1 justify-self-end">
                      {onView && (
                        <button
                          type="button"
                          onClick={() => onView(order)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                          title="مشاهده"
                          aria-label="مشاهده"
                        >
                          <Icon name="eye" className="h-4 w-4" />
                        </button>
                      )}
                      {onEdit && order.status === "draft" && (
                        <button
                          type="button"
                          onClick={() => onEdit(order)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                          title="ویرایش"
                          aria-label="ویرایش"
                        >
                          <Icon name="pencil-square" className="h-4 w-4" />
                        </button>
                      )}
                      {onPrint && (
                        <button
                          type="button"
                          onClick={() => onPrint(order)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                          title="چاپ"
                          aria-label="چاپ"
                        >
                          <Icon name="printer" className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
