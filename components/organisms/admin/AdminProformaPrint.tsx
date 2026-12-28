"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  fetchProformaDetail,
  type ProformaDetail,
} from "@/hooks/queries/use-admin-finance";
import { formatIntegerDigits } from "@/lib/i18n/format";

interface Props {
  proformaId: number | null;
  open: boolean;
  onClose: () => void;
  /** چاپ خودکار بعد از رسیدن داده (چاپ مستقیم از لیست) */
  autoPrint?: boolean;
}

/**
 * مودال پیش‌نمایش و چاپ پیش‌فاکتور — همان pipeline چاپ فاکتور POS
 * (pos-invoice-print-root + کلاس body هنگام چاپ، فقط خود سند چاپ می‌شود).
 */
export function AdminProformaPrint({ proformaId, open, onClose, autoPrint = false }: Props) {
  const { locale, formatDate } = useLocale();
  const { formatMoney, formatMoneyNoUnit } = useCurrency();
  const [detail, setDetail] = useState<ProformaDetail | null>(null);
  const [error, setError] = useState("");
  /** ریست حالت هنگام تغییر پیش‌فاکتور — الگوی رسمی React در فاز رندر */
  const [prevFetchKey, setPrevFetchKey] = useState<number | null>(null);
  const fetchKey = open ? proformaId : null;
  if (fetchKey !== prevFetchKey) {
    setPrevFetchKey(fetchKey);
    setDetail(null);
    setError("");
  }
  // در حال دریافت = مودال باز است ولی دادهٔ همین پیش‌فاکتور هنوز نرسیده
  const loading = fetchKey !== null && !detail && !error;

  // مسیرسازی RTL برای چاپ فارسی
  const dir = locale === "en" ? "ltr" : "rtl";

  useEffect(() => {
    if (!open || !proformaId) return;
    let cancelled = false;
    fetchProformaDetail(proformaId)
      .then((data) => {
        if (cancelled) return;
        if (!data) {
          setError("پیش‌فاکتور یافت نشد.");
          return;
        }
        setDetail(data);
      })
      .catch(() => {
        if (!cancelled) setError("خطا در دریافت پیش‌فاکتور.");
      });
    return () => {
      cancelled = true;
    };
  }, [open, proformaId]);

  // چاپ خودکار بعد از آماده شدن داده (چاپ مستقیم از لیست)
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
    if (!autoPrint || !detail || printedRef.current) return;
    printedRef.current = true;
    const frame = requestAnimationFrame(() => {
      window.print();
      onCloseRef.current();
    });
    return () => cancelAnimationFrame(frame);
  }, [autoPrint, detail, open]);

  // کلید ESC برای بستن
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // هنگام چاپ: فقط خود سند چاپ شود (بقیهٔ صفحه/مودال‌ها پنهان)
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("pos-invoice-printing");
    return () => document.body.classList.remove("pos-invoice-printing");
  }, [open]);

  if (!open) return null;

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
          <h3 className="text-sm font-bold">پیش‌نمایش پیش‌فاکتور</h3>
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
          {loading ? (
            <p className="py-10 text-center text-xs text-zinc-500">
              در حال دریافت پیش‌فاکتور…
            </p>
          ) : error ? (
            <p className="py-10 text-center text-xs text-rose-600">{error}</p>
          ) : detail ? (
            <>
              <div className="text-start">
                <h2 className="text-xl font-extrabold tracking-tight">
                  فروشگاه شهر ساختمانی
                </h2>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  پیش‌فاکتور فروش
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-y border-dashed border-zinc-300 py-3 text-[11px] dark:border-zinc-600">
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    شماره پیش‌فاکتور:{" "}
                  </span>
                  <span className="font-bold">{detail.proforma_number}</span>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    تاریخ:{" "}
                  </span>
                  <span>{formatDate(detail.created_at)}</span>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    اعتبار تا:{" "}
                  </span>
                  <span>
                    {detail.valid_until ? formatDate(detail.valid_until) : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    وضعیت:{" "}
                  </span>
                  <span className="font-bold">
                    {detail.status === "draft"
                      ? "پیش‌نویس"
                      : detail.status === "sent"
                        ? "ارسال‌شده"
                        : detail.status === "approved"
                          ? "تأییدشده"
                          : detail.status === "converted"
                            ? "تبدیل‌شده"
                            : detail.status === "cancelled"
                              ? "ابطال‌شده"
                              : detail.status}
                  </span>
                </div>
              </div>

              {/* اطلاعات خریدار */}
              <div className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-[11px] dark:bg-zinc-800">
                <div className="font-bold">اطلاعات خریدار</div>
                <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
                  <div>نام: {detail.buyer_name ?? "—"}</div>
                  <div>تلفن: {detail.buyer_phone ?? "—"}</div>
                  {detail.buyer_national_code ? (
                    <div>کد ملی: {detail.buyer_national_code}</div>
                  ) : null}
                </div>
              </div>

              {/* اقلام */}
              <table className="mt-4 w-full border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-zinc-300 dark:border-zinc-600">
                    <th className="py-1.5 text-start font-bold">کالا</th>
                    <th className="py-1.5 text-center font-bold">تعداد</th>
                    <th className="py-1.5 text-end font-bold">قیمت واحد</th>
                    <th className="py-1.5 text-end font-bold">تخفیف</th>
                    <th className="py-1.5 text-end font-bold">جمع ردیف</th>
                  </tr>
                </thead>
                <tbody>
                  {(detail.items ?? []).map((it) => (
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
                      <td className="py-1.5 text-end tabular-nums text-rose-600">
                        {it.discount_amount
                          ? formatMoneyNoUnit(it.discount_amount)
                          : "—"}
                      </td>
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
                  <span className="text-zinc-500 dark:text-zinc-400">
                    جمع کالاها
                  </span>
                  <span className="tabular-nums">
                    {formatMoney(detail.subtotal_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">تخفیف</span>
                  <span
                    className={`tabular-nums ${detail.discount_amount ? "text-rose-600" : ""}`}
                  >
                    {formatMoney(detail.discount_amount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">
                    مالیات ({detail.tax_rate ?? 0}٪)
                  </span>
                  <span className="tabular-nums">
                    {formatMoney(detail.tax_amount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-zinc-300 pt-1.5 text-sm font-extrabold dark:border-zinc-600">
                  <span>مبلغ نهایی</span>
                  <span className="tabular-nums">
                    {formatMoney(detail.final_amount)}
                  </span>
                </div>
              </div>

              <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-center text-[11px] text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                این پیش‌فاکتور سند فروش نیست و تا تاریخ اعتبار قابل تبدیل به
                فاکتور رسمی یا عادی است.
              </div>

              <p className="mt-4 text-center text-[10px] text-zinc-400 dark:text-zinc-500">
                با تشکر از اعتماد شما
              </p>
            </>
          ) : null}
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
            onClick={() => window.print()}
            disabled={!detail}
            className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
          >
            چاپ پیش‌فاکتور
          </button>
        </div>
      </div>
    </div>
  );
}
