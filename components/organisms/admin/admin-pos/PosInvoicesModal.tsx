"use client";

import { Icon } from "@/components/atoms/Icon";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import type { PosOrder } from "@/types/pos";
import type { TodayInvoiceRow } from "./pos-types";
import type { PosProformaRow } from "@/hooks/queries/use-pos";

export interface PosInvoicesModalProps {
  open: boolean;
  onClose: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  invoices: TodayInvoiceRow[];
  /** مشاهدهٔ جزئیات فاکتور (پیش‌نمایش چاپ) */
  onViewOrder?: (order: PosOrder) => void;
  onPrintOrder: (order: PosOrder) => void;
  onEditInvoice: (order: PosOrder) => void;
  onOpenRevisions: (order: PosOrder) => void;
  /** پیش‌فاکتور: مشاهده، ویرایش (باز شدن در فرم) و چاپ */
  onViewProforma?: (order: PosProformaRow) => void;
  onEditProforma?: (order: PosProformaRow) => void;
  onPrintProforma?: (order: PosProformaRow) => void;
  t: (key: string) => string;
  formatMoney: (amount: number) => string;
}

/** مودال «فاکتورهای امروز» — جستجو/بارکد، چاپ، ویرایش و تاریخچهٔ بازنگری هر فاکتور */
export function PosInvoicesModal({
  open,
  onClose,
  search,
  onSearchChange,
  invoices,
  onViewOrder,
  onPrintOrder,
  onEditInvoice,
  onOpenRevisions,
  onViewProforma,
  onEditProforma,
  onPrintProforma,
  t,
  formatMoney,
}: PosInvoicesModalProps) {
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
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        {/* نوار جستجو — بارکدخوان سخت‌افزاری + دوربین */}
        <div className="border-b border-gray-100 px-5 py-3 dark:border-white/10">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <AdminPanelSearchBar
                value={search}
                onChange={onSearchChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const found = invoices[0];
                    if (found && found.kind !== "proforma") {
                      onPrintOrder(found);
                    }
                  }
                }}
                placeholder={t("admin.posInvoicesSearch")}
                inputClassName="font-dana"
                endAction={
                  <AdminBarcodeScanButton
                    size="md"
                    onScan={onSearchChange}
                    className="pointer-events-auto"
                  />
                }
              />
            </div>
          </div>
        </div>
        <div className="pos-invoices-scrollbar flex-1 overflow-y-auto px-5 pb-1 pt-1">
          <div className="py-4">
          {invoices.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-400">
              {search.trim()
                ? t("admin.posInvoicesSearchEmpty")
                : t("admin.posInvoicesEmpty")}
            </p>
          )}
          <div className="flex flex-col gap-2">
            {invoices.map((order) => (
              // ردیف جدولی: مشخصات | مبلغ | بج وضعیت | عملیات (هر گروه در ستون خودش)
              <div
                key={order.kind === "proforma" ? `proforma-${order.id}` : order.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 rounded-xl border border-gray-100 px-4 py-3 text-right transition hover:border-orange-200 sm:grid-cols-[minmax(0,1fr)_7rem_6.5rem_7rem] dark:border-white/10 dark:hover:border-orange-300/30"
              >
                <div className="min-w-0">
                  <span className="block truncate text-sm font-dana-medium text-zinc-700 dark:text-white">
                    {order.order_number}
                  </span>
                  <span className="block text-xs text-gray-400">
                    {order.kind === "proforma"
                      ? (order.buyer_name ?? t("admin.posGuestCustomer"))
                      : (order.sold_to?.name ?? t("admin.posGuestCustomer"))}{" "}
                    • {order.created_at_jalali}
                  </span>
                </div>
                {/* مبلغ */}
                <span className="justify-self-end whitespace-nowrap text-sm font-dana-demibold text-zinc-700 sm:justify-self-center dark:text-white">
                  {formatMoney(order.final_amount)}
                </span>
                {/* بج وضعیت */}
                <span className="justify-self-start sm:justify-self-center">
                  {order.kind === "proforma" ? (
                    // پیش‌فاکتور — سند است؛ وضعیت پرداخت ندارد
                    <span className="badge-center rounded-md bg-violet-50 px-1.5 py-0.5 text-[11px] text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                      {t("admin.invoiceKindProforma")}
                    </span>
                  ) : (
                    <span
                      className={
                        "badge-center rounded-md px-1.5 py-0.5 text-[11px] " +
                        (order.payment_status === "paid"
                          ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                          : order.payment_status === "partially_paid"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                            : "bg-gray-50 text-gray-500 dark:bg-zinc-700 dark:text-gray-300")
                      }
                    >
                      {order.payment_status_label}
                    </span>
                  )}
                </span>
                {/* عملیات: پیش‌فاکتور (مشاهده/ویرایش/چاپ) یا فاکتور فروش (تاریخچه/ویرایش/چاپ) */}
                <div className="flex items-center gap-1 justify-self-end sm:justify-self-center">
                  {order.kind === "proforma" ? (
                    <>
                      {onViewProforma && (
                        <button
                          type="button"
                          onClick={() => onViewProforma(order)}
                          title={t("admin.view")}
                          aria-label={t("admin.view")}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                        >
                          <Icon name="eye" className="h-4 w-4" />
                        </button>
                      )}
                      {onEditProforma && (
                        <button
                          type="button"
                          onClick={() => onEditProforma(order)}
                          title={t("admin.posEditInvoiceAction")}
                          aria-label={t("admin.posEditInvoiceAction")}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                        >
                          <Icon name="pencil-square" className="h-4 w-4" />
                        </button>
                      )}
                      {onPrintProforma && (
                        <button
                          type="button"
                          onClick={() => onPrintProforma(order)}
                          title={t("admin.posPrintInvoiceAction")}
                          aria-label={t("admin.posPrintInvoiceAction")}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                        >
                          <Icon name="printer" className="h-4 w-4" />
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {onViewOrder && (
                        <button
                          type="button"
                          onClick={() => onViewOrder(order)}
                          title={t("admin.posViewDetail")}
                          aria-label={t("admin.posViewDetail")}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                        >
                          <Icon name="eye" className="h-4 w-4" />
                        </button>
                      )}
                      {(order.revisions_count ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenRevisions(order)}
                          title={t("admin.posRevisionHistoryOpen")}
                          aria-label={t("admin.posRevisionHistoryOpen")}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                        >
                          <svg
                            className="h-4 w-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
                            <path d="M3 3v5h5" />
                            <path d="M12 7v5l3 2" />
                          </svg>
                        </button>
                      )}
                      {/* ویرایش */}
                      <button
                        type="button"
                        onClick={() => onEditInvoice(order)}
                        title={t("admin.posEditInvoiceAction")}
                        aria-label={t("admin.posEditInvoiceAction")}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                      >
                        <Icon name="pencil-square" className="h-4 w-4" />
                      </button>
                      {/* چاپ بدون باز کردن فاکتور */}
                      <button
                        type="button"
                        onClick={() => onPrintOrder(order)}
                        title={t("admin.posPrintInvoiceAction")}
                        aria-label={t("admin.posPrintInvoiceAction")}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                      >
                        <Icon name="printer" className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
