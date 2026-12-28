"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { generateBarcodeSvg } from "@/lib/generate-barcode";
import { ensureDigitsForLocale, formatIntegerDigits } from "@/lib/i18n/format";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import type { PosOrder } from "@/types/pos";

interface Props {
  order: PosOrder | null;
  open: boolean;
  onClose: () => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  /** چاپ خودکار بعد از رندر پیش‌نمایش (چاپ مستقیم از لیست) */
  autoPrint?: boolean;
}

/**
 * مدال پیش‌نمایش و چاپ فاکتور فروش حضوری و رسمی
 *
 * از pipeline بارکد پروژه استفاده می‌کند:
 *  - EAN-13/Code128 (اسکنر لیزری) → lib/generate-barcode.ts
 */
export function PosInvoicePrint({
  order,
  open,
  onClose,
  loading = false,
  error = null,
  onRetry,
  autoPrint = false,
}: Props) {
  const { t, locale } = useLocale();
  const { formatMoney, formatMoneyNoUnit } = useCurrency();

  // بارکد خطی مستقیماً از order مشتقال می‌شود (سنکرون و ارزان) — بدون state و effect
  const barcodeSvg = useMemo(
    () =>
      open && order
        ? generateBarcodeSvg(order.barcode, {
            width: 1.6,
            height: 40,
            margin: 4,
            displayValue: true, // number shown inside the barcode image
          })
        : null,
    [open, order],
  );

  // مسیرسازی RTL برای چاپ فارسی
  const dir = locale === "en" ? "ltr" : "rtl";

  // کلید ESC برای بستن
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // هنگام چاپ: فقط خودِ فاکتور چاپ شود (بقیهٔ صفحه/مودال‌ها پنهان)
  useEffect(() => {
    if (!open || !order) return;
    document.body.classList.add("pos-invoice-printing");
    return () => document.body.classList.remove("pos-invoice-printing");
  }, [open, order]);

  // چاپ خودکار بعد از رندر شدن پیش‌نمایش (چاپ مستقیم از لیست)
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

  if (!order) {
    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
      >
        <div
          dir={dir}
          className="w-full max-w-[480px] rounded-2xl bg-white p-6 text-center font-sans text-zinc-900 shadow-2xl dark:bg-zinc-900 dark:text-zinc-100"
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-sm font-bold">پیش‌نمایش فاکتور</h3>
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">
            {loading ? "در حال دریافت اطلاعات فاکتور…" : error}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {error && onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-600"
              >
                تلاش مجدد
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              بستن
            </button>
          </div>
        </div>
      </div>
    );
  }

  const items = order.items ?? [];
  // اگر هیچ تخفیفی (ردیفی یا کلی) نبود، ستون و بخش تخفیف اصلاً نمایش داده نمی‌شود
  const hasDiscount =
    (order.total_discount_amount ?? 0) > 0 ||
    items.some((it) => (it.discount_amount ?? 0) > 0);
  const payments = order.payments ?? [];
  const receivedPayments = payments.filter((payment) => payment.amount > 0);
  const refundedPayments = payments.filter((payment) => payment.amount < 0);
  const paid = payments.reduce((sum, payment) => sum + (payment.amount ?? 0), 0);
  const remaining = (order.final_amount ?? 0) - paid;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className={`pos-invoice-print-root fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 print:static print:p-0 print:bg-white backdrop-blur-[1px] ${autoPrint ? "invisible" : ""}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        dir={dir}
        className="flex max-h-[90vh] w-full max-w-[480px] flex-col overflow-hidden rounded-2xl bg-white font-sans text-zinc-900 shadow-2xl print:max-h-none print:max-w-none print:rounded-none print:shadow-none dark:bg-zinc-900 dark:text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* هدر مودال — در چاپ مخفی است */}
        <div className="relative flex items-center justify-center border-b border-zinc-200 px-5 py-3 print:hidden dark:border-zinc-700">
          <h3 className="text-sm font-bold">پیش‌نمایش فاکتور</h3>
          <button
            onClick={onClose}
            className="absolute end-3 rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="بستن"
          >
            ✕
          </button>
        </div>

        {/* بدنه قابل چاپ */}
        <div className="scrollbar-ghost overflow-y-auto px-6 py-5 print:overflow-visible">
          <div className="text-center">
            <h2 className="text-xl font-extrabold tracking-tight">
              فروشگاه شهر ساختمانی
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              فاکتور فروش
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-y border-dashed border-zinc-300 py-3 text-[11px] dark:border-zinc-600">
            <div>
              <span className="text-zinc-500 dark:text-zinc-400">شماره فاکتور: </span>
              <span className="font-bold">{order.order_number}</span>
            </div>
            <div>
              <span className="text-zinc-500 dark:text-zinc-400">تاریخ: </span>
              <span dir="ltr" className="inline-block">
                {ensureDigitsForLocale(
                  locale === "fa" && order.created_at_jalali
                    ? order.created_at_jalali
                    : order.created_at,
                  locale
                )}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 dark:text-zinc-400">صندوق‌دار: </span>
              <span>{order.pos_operator?.name ?? "—"}</span>
            </div>
            <div>
              <span className="text-zinc-500 dark:text-zinc-400">وضعیت پرداخت: </span>
              <span className="font-bold">
                {order.payment_status === "paid"
                  ? "پرداخت‌شده"
                  : order.payment_status === "partially_paid"
                    ? "نسیه (باقی‌مانده)"
                    : "در انتظار"}
              </span>
            </div>
          </div>

          {/* اطلاعات خریدار — همیشه نمایش داده می‌شود (فروش حضوری) */}
          <div className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-[11px] dark:bg-zinc-800">
            <div className="font-bold">اطلاعات خریدار</div>
            <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
              <div>
                نام: {order.sold_to?.name ?? t("admin.posGuestCustomer")}
              </div>
              <div>
                تلفن:{" "}
                {order.sold_to?.phone
                  ? formatMobileForDisplay(order.sold_to.phone, locale)
                  : "—"}
              </div>
              {order.sold_to?.national_code ? (
                <div>
                  کد ملی:{" "}
                  {ensureDigitsForLocale(order.sold_to.national_code, locale)}
                </div>
              ) : null}
            </div>
          </div>

          {/* اقلام */}
          <table className="mt-4 w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-zinc-300 dark:border-zinc-600">
                <th className="py-1.5 text-start font-bold">کالا</th>
                <th className="py-1.5 text-center font-bold">تعداد</th>
                <th className="py-1.5 text-end font-bold">فی</th>
                {hasDiscount ? (
                  <th className="py-1.5 text-end font-bold">
                    {t("admin.posDiscount")}
                  </th>
                ) : null}
                <th className="py-1.5 text-end font-bold">
                  {t("admin.posTotal")}
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr
                  key={it.id}
                  className="border-b border-zinc-100 dark:border-zinc-800"
                >
                  <td className="py-1.5 text-start">
                    <div className="font-medium">{it.product_name}</div>
                    {it.variation_name ? (
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        {it.variation_name}
                      </div>
                    ) : null}
                  </td>
                  <td className="py-1.5 text-center tabular-nums">
                    {formatIntegerDigits(it.quantity, locale)}
                  </td>
                  <td className="py-1.5 text-end tabular-nums">
                    {formatMoneyNoUnit(it.unit_price)}
                  </td>
                  {hasDiscount ? (
                    <td className="py-1.5 text-end tabular-nums text-rose-600">
                      {it.discount_amount
                        ? formatMoneyNoUnit(it.discount_amount)
                        : "—"}
                    </td>
                  ) : null}
                  <td className="py-1.5 text-end font-bold tabular-nums">
                    {formatMoneyNoUnit(it.total_price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* جمع‌بندی */}
          <div className="mt-3 space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">جمع کالاها</span>
              <span className="tabular-nums">
                {formatMoney(order.total_items_amount)}
              </span>
            </div>
            {hasDiscount ? (
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">تخفیف</span>
                <span
                  className={`tabular-nums ${order.total_discount_amount ? "text-rose-600" : ""}`}
                >
                  {order.total_discount_amount
                    ? formatMoney(order.total_discount_amount)
                    : formatMoney(0)}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">
                مالیات ({order.tax_rate ?? 0}٪)
              </span>
              <span className="tabular-nums">
                {formatMoney(order.tax_amount ?? 0)}
              </span>
            </div>
            <div className="flex justify-between border-t border-zinc-300 pt-1.5 text-sm font-extrabold dark:border-zinc-600">
              <span>مبلغ نهایی</span>
              <span className="tabular-nums">
                {formatMoney(order.final_amount)}
              </span>
            </div>
            {remaining > 0 ? (
              <div className="flex justify-between font-bold text-rose-600">
                <span>باقی‌مانده (نسیه)</span>
                <span className="tabular-nums">{formatMoney(remaining)}</span>
              </div>
            ) : null}
          </div>

          {/* روش‌های پرداخت */}
          {receivedPayments.length > 0 ? (
            <div className="mt-3 text-[11px]">
              <div className="font-bold">روش پرداخت</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {receivedPayments.map((p) => (
                  <span
                    key={p.id}
                    className="rounded-full bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800"
                  >
                    {PAYMENT_LABELS[p.method] ?? p.method}: {formatMoney(p.amount)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {refundedPayments.length > 0 ? (
            <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:bg-amber-900/20 dark:text-amber-200">
              <div className="font-bold">{t("admin.posPayToCustomer")}</div>
              <div className="mt-1 space-y-1">
                {refundedPayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex justify-between gap-3"
                  >
                    <span>{PAYMENT_LABELS[payment.method] ?? payment.method}</span>
                    <span className="shrink-0 font-bold tabular-nums">
                      {formatMoney(Math.abs(payment.amount))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* بارکد خطی قابل اسکن با اسکنر لیزری — عدد داخل تصویر، عرض محدود به عرض فاکتور */}
          <div className="mt-5 flex flex-col items-center gap-1">
            {barcodeSvg ? (
              <div
                className="w-full max-w-full overflow-hidden [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
                dangerouslySetInnerHTML={{ __html: barcodeSvg }}
              />
            ) : null}
          </div>

          {order.invoice ? (
            <div className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-center text-[11px] text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
              فاکتور رسمی شماره {order.invoice.invoice_number} صادر شد
            </div>
          ) : null}

          <p className="mt-4 text-center text-[10px] text-zinc-400 dark:text-zinc-500">
            با تشکر از خرید شما — کالاهای فروخته‌شده قابل بازگشت نیستند
          </p>
        </div>

        {/* فوتر مودال — در چاپ مخفی است */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 px-5 py-3 print:hidden dark:border-zinc-700">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            بستن
          </button>
          <button
            onClick={handlePrint}
            className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-600"
          >
            چاپ فاکتور
          </button>
        </div>
      </div>
    </div>
  );
}

const PAYMENT_LABELS: Record<string, string> = {
  cash: "نقدی",
  pos: "کارتخوان",
  card_to_card: "کارت‌به‌کارت",
  wallet: "کیف پول",
  credit: "نسیه",
  online: "آنلاین",
  cod: "پرداخت در محل",
};
