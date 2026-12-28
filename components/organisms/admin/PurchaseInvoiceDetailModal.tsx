"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/atoms/Icon";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { usePurchaseOrderDetail } from "@/hooks/queries/use-admin-finance";
import type { PurchaseOrderDetail } from "@/types/admin-accounting";
import { PURCHASE_STATUS_BADGES } from "./PurchaseInvoicesModal";

/** برچسب روش پرداخت ردیف‌های فاکتور خرید */
const METHOD_LABELS: Record<string, string> = {
  cash: "نقدی",
  pos: "کارتخوان",
  card_to_card: "کارت به کارت",
  online: "آنلاین",
  cheque: "چک",
  credit: "امانی/اعتباری",
};

export interface PurchaseInvoiceDetailModalProps {
  /** شناسه فاکتور؛ null یعنی بسته */
  orderId: number | null;
  onClose: () => void;
  /** ویرایش فقط برای پیش‌نویس */
  onEdit?: (order: PurchaseOrderDetail) => void;
  /** چاپ خودکار بعد از آماده شدن داده (چاپ مستقیم از لیست) */
  autoPrint?: boolean;
  formatMoney: (amount: number) => string;
  formatDateTime: (value: string | Date) => string;
}

/** تاریخ خالی نمی‌شود؛ مقدار خالی «—» است */
const dash = (value?: string | null) => (value && value.trim() ? value : "—");

/**
 * مودال مشاهده و چاپ فاکتور خرید: اقلام، ردیف‌های پرداخت، جمع‌بندی و یادداشت.
 * دکمهٔ چاپ با کلاس body (purchase-invoice-printing) فقط همین برگه را چاپ می‌کند.
 */
export function PurchaseInvoiceDetailModal({
  orderId,
  onClose,
  onEdit,
  autoPrint = false,
  formatMoney,
  formatDateTime,
}: PurchaseInvoiceDetailModalProps) {
  const open = orderId !== null;
  const { data: order, isLoading, isError, error } = usePurchaseOrderDetail(orderId);

  // ESC برای بستن
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // هنگام چاپ: فقط برگهٔ فاکتور خرید چاپ شود (همان روش فاکتور POS)
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("purchase-invoice-printing");
    return () => document.body.classList.remove("purchase-invoice-printing");
  }, [open]);

  // چاپ مستقیم از لیست: فقط یک بار، بعد از رسیدن داده
  // مودال روی صفحه دیده نمی شود (invisible) و بعد از پنجرهٔ چاپ خودش بسته می شود
  const printedRef = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) {
      printedRef.current = false;
      return;
    }
    if (!autoPrint || !order || printedRef.current) return;
    printedRef.current = true;
    const frame = requestAnimationFrame(() => {
      window.print();
      onCloseRef.current();
    });
    return () => cancelAnimationFrame(frame);
  }, [autoPrint, open, order]);

  if (!open) return null;

  const badge = order
    ? (PURCHASE_STATUS_BADGES[order.status] ?? {
        label: order.status,
        cls: "bg-gray-50 text-gray-500 dark:bg-zinc-700 dark:text-gray-300",
      })
    : null;
  const canEdit = order?.status === "draft";
  const payments = order?.payments ?? [];

  return (
    <div className={`purchase-invoice-print-root fixed inset-0 z-[96] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px] ${autoPrint ? "invisible" : ""}`}>
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate font-dana-demibold text-lg text-zinc-800 dark:text-white">
              {order ? `فاکتور خرید ${order.purchase_number}` : "فاکتور خرید"}
            </h3>
            {badge && (
              <span className={`badge-center shrink-0 rounded-md px-1.5 py-0.5 text-[11px] ${badge.cls}`}>
                {badge.label}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {order && canEdit && onEdit && (
              <button
                type="button"
                onClick={() => onEdit(order)}
                className="flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-dana text-zinc-600 transition hover:border-orange-300 hover:text-orange-600 dark:border-white/15 dark:text-gray-300"
              >
                <Icon name="pencil-square" className="h-3.5 w-3.5" />
                ویرایش
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!order}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-dana text-zinc-600 transition hover:border-orange-300 hover:text-orange-600 disabled:opacity-40 dark:border-white/15 dark:text-gray-300"
            >
              <Icon name="printer" className="h-3.5 w-3.5" />
              چاپ
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
              aria-label="بستن"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="scrollbar-ghost flex-1 overflow-y-auto px-5 py-4">
          {isLoading && (
            <div className="py-10">
              <AdminLoadingState variant="dots" className="mx-auto" />
            </div>
          )}
          {isError && (
            <p className="py-10 text-center text-sm font-dana text-red-500">
              {(error as Error)?.message ?? "دریافت فاکتور ناموفق بود."}
            </p>
          )}
          {order && (
            <div className="flex flex-col gap-4 font-dana text-sm text-zinc-700 dark:text-gray-200">
              {/* سربرگ */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-2xl border border-gray-100 p-3 dark:border-white/10 sm:grid-cols-3">
                <div>
                  <span className="block text-[11px] text-gray-400">همکار / طرف حساب</span>
                  <span className="block truncate">
                    {order.party?.name ?? order.supplier?.name ?? "بدون نام"}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-gray-400">تاریخ ثبت</span>
                  <span className="block">{formatDateTime(order.created_at)}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-gray-400">تاریخ فاکتور</span>
                  <span className="block">{dash(order.invoice_date)}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-gray-400">شماره فاکتور</span>
                  <span className="block">{dash(order.invoice_number)}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-gray-400">انبار</span>
                  <span className="block">{dash(order.warehouse?.name)}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-gray-400">سررسید</span>
                  <span className="block">{dash(order.due_at)}</span>
                </div>
                {(order.waybill_number || order.vehicle_plate) && (
                  <div>
                    <span className="block text-[11px] text-gray-400">بارنامه / پلاک</span>
                    <span className="block">
                      {dash(order.waybill_number)} / {dash(order.vehicle_plate)}
                    </span>
                  </div>
                )}
              </div>

              {/* اقلام */}
              <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-white/10">
                <table className="w-full text-right text-xs">
                  <thead className="bg-gray-50 text-gray-500 dark:bg-white/5 dark:text-gray-300">
                    <tr>
                      <th className="px-3 py-2 font-dana-medium">#</th>
                      <th className="px-3 py-2 font-dana-medium">کالا</th>
                      <th className="px-3 py-2 font-dana-medium">تعداد</th>
                      <th className="px-3 py-2 font-dana-medium">بهای واحد</th>
                      <th className="px-3 py-2 font-dana-medium">تخفیف</th>
                      <th className="px-3 py-2 font-dana-medium">جمع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item, index) => (
                      <tr key={item.id} className="border-t border-gray-100 dark:border-white/10">
                        <td className="px-3 py-2 text-gray-400">{index + 1}</td>
                        <td className="px-3 py-2">
                          {item.product_name ?? "بدون نام"}
                          {item.variation_name ? ` — ${item.variation_name}` : ""}
                        </td>
                        <td className="px-3 py-2">{item.quantity_ordered}</td>
                        <td className="px-3 py-2">{formatMoney(item.unit_cost)}</td>
                        <td className="px-3 py-2">{item.discount_amount > 0 ? formatMoney(item.discount_amount) : "—"}</td>
                        <td className="px-3 py-2">{formatMoney(item.total_cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* پرداخت‌ها */}
              {payments.length > 0 && (
                <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-white/10">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-gray-50 text-gray-500 dark:bg-white/5 dark:text-gray-300">
                      <tr>
                        <th className="px-3 py-2 font-dana-medium">روش</th>
                        <th className="px-3 py-2 font-dana-medium">نوع</th>
                        <th className="px-3 py-2 font-dana-medium">مبلغ</th>
                        <th className="px-3 py-2 font-dana-medium">تاریخ / سررسید</th>
                        <th className="px-3 py-2 font-dana-medium">مشخصات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((row) => (
                        <tr key={row.id} className="border-t border-gray-100 dark:border-white/10">
                          <td className="px-3 py-2">{METHOD_LABELS[row.method] ?? row.method}</td>
                          <td className="px-3 py-2">
                            {row.payment_type === "credit" ? (
                              <span className="text-amber-600">اعتباری</span>
                            ) : (
                              <span className="text-green-600">نقدی</span>
                            )}
                          </td>
                          <td className="px-3 py-2">{formatMoney(row.amount)}</td>
                          <td className="px-3 py-2">{dash(row.due_at ?? row.paid_at)}</td>
                          <td className="px-3 py-2 text-gray-500">
                            {[
                              row.bank_name,
                              row.serial_number && `سری ${row.serial_number}`,
                              row.sayad_id && `صیاد ${row.sayad_id}`,
                              row.card_last4 && `کارت ${row.card_last4}`,
                              row.reference && `پیگیری ${row.reference}`,
                            ]
                              .filter(Boolean)
                              .join(" • ") || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* جمع‌بندی */}
              <div className="flex flex-col gap-1 rounded-2xl border border-gray-100 p-3 dark:border-white/10">
                <div className="flex justify-between"><span className="text-gray-500">جمع اقلام</span><span>{formatMoney(order.subtotal_amount)}</span></div>
                {(order.discount_amount ?? 0) > 0 && (
                  <div className="flex justify-between"><span className="text-gray-500">تخفیف</span><span>− {formatMoney(order.discount_amount ?? 0)}</span></div>
                )}
                {(order.shipping_amount ?? 0) > 0 && (
                  <div className="flex justify-between"><span className="text-gray-500">حمل</span><span>{formatMoney(order.shipping_amount ?? 0)}</span></div>
                )}
                {(order.tax_amount ?? 0) > 0 && (
                  <div className="flex justify-between"><span className="text-gray-500">مالیات</span><span>{formatMoney(order.tax_amount ?? 0)}</span></div>
                )}
                <div className="mt-1 flex justify-between border-t border-gray-100 pt-1 font-dana-demibold dark:border-white/10">
                  <span>مبلغ کل</span>
                  <span>{formatMoney(order.total_amount)}</span>
                </div>
                <div className="flex justify-between text-green-600">
                  <span>پرداخت‌شده</span>
                  <span>{formatMoney(order.paid_amount ?? 0)}</span>
                </div>
                <div className="flex justify-between text-amber-600">
                  <span>مانده</span>
                  <span>{formatMoney(Math.max(0, order.total_amount - (order.paid_amount ?? 0)))}</span>
                </div>
              </div>

              {order.notes && (
                <div className="rounded-2xl border border-gray-100 p-3 text-xs text-gray-500 dark:border-white/10">
                  <span className="mb-1 block text-[11px] text-gray-400">یادداشت</span>
                  {order.notes}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
