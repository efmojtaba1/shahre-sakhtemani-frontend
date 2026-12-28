"use client";

import { useEffect, useRef, useState } from "react";
import { useAdminOrder } from "@/hooks/queries/use-admin-panel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";

export type OrderReceiptAction = "print" | "download";

interface AdminOrderReceiptPrintProps {
  /** شماره سفارش — null یعنی مودال بسته است */
  orderNumber: string | null;
  /** اقدام خودکار بعد از رسیدن داده (دکمهٔ چاپ/دانلود جدول) */
  autoAction?: OrderReceiptAction | null;
  onClose: () => void;
}

const ACTION_PRIMARY_CLASS =
  "inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl bg-orange-300 px-4 py-2 text-sm font-dana-medium text-zinc-800 transition-all hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-900";
const ACTION_SECONDARY_CLASS =
  "inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl border border-orange-300/40 px-3 py-2 text-sm font-dana text-orange-300 transition-all hover:border-orange-300/55 hover:text-orange-400 disabled:cursor-not-allowed disabled:opacity-50 dark:border-orange-300/25 dark:text-orange-200 dark:hover:text-orange-100";

/** رسید چاپی سفارش عادی (بدون فاکتور رسمی) + دانلود PDF سمت کلاینت */
export function AdminOrderReceiptPrint({
  orderNumber,
  autoAction = null,
  onClose,
}: AdminOrderReceiptPrintProps) {
  const { t, locale, formatDate } = useLocale();
  const { formatMoney } = useCurrency();
  const orderQuery = useAdminOrder(orderNumber ?? "");
  const order = orderQuery.data ?? null;
  const receiptRef = useRef<HTMLDivElement>(null);
  /** کلید اقدام خودکاری که اجرا شده — فقط داخل افکت خوانده/نوشته می‌شود */
  const autoDoneKeyRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = orderNumber !== null;

  // class چاپ مشترک با فاکتور POS: هنگام چاپ فقط همین رسید دیده شود
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("pos-invoice-printing");
    return () => document.body.classList.remove("pos-invoice-printing");
  }, [open]);

  // ESC
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);


  async function downloadPdf() {
    const target = receiptRef.current;
    if (!target || !order) return;
    setBusy(true);
    setError("");
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(target, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        scrollX: 0,
        scrollY: 0,
      });
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pxToMm = 0.264583;
      const imgW = canvas.width * pxToMm;
      const imgH = canvas.height * pxToMm;
      const scale = Math.min(pageW / imgW, pageH / imgH);
      pdf.addImage(imgData, "JPEG", (pageW - imgW * scale) / 2, 0, imgW * scale, imgH * scale);
      pdf.save(`Order-${order.order_number}.pdf`);
    } catch {
      setError(t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  // اقدام خودکار بعد از رندر رسید (دکمه های چاپ/دانلود جدول)
  // چاپ مستقیم: رسید روی صفحه دیده نمی شود (invisible) و بعد از چاپ بسته می شود
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) {
      autoDoneKeyRef.current = null;
      return;
    }
    if (!order || !autoAction) return;
    const autoKey = `${orderNumber}:${autoAction}`;
    if (autoDoneKeyRef.current === autoKey) return;
    autoDoneKeyRef.current = autoKey;
    if (autoAction === "print") {
      window.print();
      onCloseRef.current();
      return;
    }
    // بعد از paint تا html2canvas رسید رندرشده را بگیرد
    const timer = window.setTimeout(() => void downloadPdf(), 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, order, autoAction, orderNumber]);

  if (!open) return null;

  const items = order?.items ?? [];
  const total = order?.total ?? 0;
  const subtotal = order?.subtotal ?? total;

  return (
    <div
      className={`pos-invoice-print-root fixed inset-0 z-[300] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] print:static print:bg-white print:p-0 ${autoAction === "print" ? "invisible" : ""}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        dir={locale === "en" ? "ltr" : "rtl"}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 print:hidden dark:border-white/10">
          <h3 className="min-w-0 truncate font-dana-demibold text-sm text-zinc-700 dark:text-white">
            {t("admin.orderProfileTitle")} {orderNumber}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!order}
              className={ACTION_SECONDARY_CLASS}
            >
              {t("admin.invoicePrintTitle")}
            </button>
            <button
              type="button"
              onClick={() => void downloadPdf()}
              disabled={!order || busy}
              className={ACTION_PRIMARY_CLASS}
            >
              {busy ? "…" : t("admin.invoiceActionDownload")}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close")}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"
            >
              ×
            </button>
          </div>
        </div>

        <div className="scroll-linear min-h-0 flex-1 overflow-y-auto p-4">
          {orderQuery.isLoading ? (
            <p className="py-10 text-center text-sm text-gray-500">{t("common.loading")}</p>
          ) : orderQuery.isError ? (
            <div className="space-y-3 py-10 text-center">
              <p className="text-sm text-red-500">{t("common.error")}</p>
              <button
                type="button"
                onClick={() => void orderQuery.refetch()}
                className={ACTION_SECONDARY_CLASS}
              >
                {t("common.retry")}
              </button>
            </div>
          ) : order ? (
            <div
              ref={receiptRef}
              className="mx-auto w-full max-w-[720px] bg-white p-6 font-dana text-zinc-800"
            >
              <div className="flex items-start justify-between gap-4 border-b border-dashed border-gray-300 pb-4">
                <div>
                  <h2 className="font-morabba-medium text-lg text-zinc-800">رسید سفارش</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    شماره سفارش:{" "}
                    <span dir="ltr" className="font-dana-demibold">
                      {order.order_number}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">تاریخ: {formatDate(order.created_at)}</p>
                </div>
                <span className="rounded-lg bg-gray-100 px-2 py-1 text-[11px] text-zinc-600">
                  {t(`status.${order.status}`)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 border-b border-dashed border-gray-300 py-4 text-xs sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-gray-500">مشتری</p>
                  <p className="font-dana-demibold">{order.recipient_name || order.customer || "—"}</p>
                  {(order.recipient_mobile || order.customer_mobile) && (
                    <p dir="ltr" className="tabular-nums text-gray-600">
                      {formatMobileForDisplay(
                        (order.recipient_mobile || order.customer_mobile) as string,
                        locale
                      )}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-gray-500">آدرس تحویل</p>
                  <p className="leading-5 text-gray-600">
                    {[order.shipping_province, order.shipping_city, order.shipping_address]
                      .filter(Boolean)
                      .join("، ") || "—"}
                  </p>
                </div>
              </div>

              <table className="my-4 w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-300 text-gray-500">
                    <th className="py-2 text-start font-normal">#</th>
                    <th className="py-2 text-start font-normal">{t("admin.orderItemName")}</th>
                    <th className="py-2 text-center font-normal">{t("admin.orderItemQty")}</th>
                    <th className="py-2 text-center font-normal">{t("admin.orderItemUnitPrice")}</th>
                    <th className="py-2 text-end font-normal">{t("admin.orderItemLineTotal")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-gray-400">
                        {t("common.noData")}
                      </td>
                    </tr>
                  ) : (
                    items.map((item, index) => (
                      <tr key={`${item.name}-${index}`} className="border-b border-gray-100">
                        <td className="py-2 text-gray-400">{index + 1}</td>
                        <td className="py-2">{item.name}</td>
                        <td className="py-2 text-center tabular-nums">{item.quantity}</td>
                        <td className="py-2 text-center tabular-nums">
                          {formatMoney(item.unit_price)}
                        </td>
                        <td className="py-2 text-end tabular-nums">
                          {formatMoney(item.unit_price * item.quantity)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <dl className="ms-auto w-full max-w-xs space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray-500">جمع اقلام</dt>
                  <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
                </div>
                {(order.discount_amount ?? 0) > 0 && (
                  <div className="flex items-center justify-between gap-3 text-red-500">
                    <dt>تخفیف</dt>
                    <dd className="tabular-nums">{formatMoney(order.discount_amount ?? 0)}</dd>
                  </div>
                )}
                {(order.shipping_amount ?? 0) > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-gray-500">{t("admin.orderSummaryShipping")}</dt>
                    <dd className="tabular-nums">{formatMoney(order.shipping_amount ?? 0)}</dd>
                  </div>
                )}
                {(order.tax_amount ?? 0) > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-gray-500">مالیات</dt>
                    <dd className="tabular-nums">{formatMoney(order.tax_amount ?? 0)}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-gray-300 pt-2 font-dana-demibold">
                  <dt>مبلغ نهایی</dt>
                  <dd className="tabular-nums">{formatMoney(total)}</dd>
                </div>
              </dl>

              <p className="mt-6 border-t border-dashed border-gray-300 pt-3 text-center text-[10px] text-gray-400">
                این رسید سفارش است و جایگزین فاکتور رسمی نمی‌شود.
              </p>
            </div>
          ) : null}
          {error && <p className="mt-3 text-center text-xs text-red-500">{error}</p>}
        </div>
      </div>
    </div>
  );
}
