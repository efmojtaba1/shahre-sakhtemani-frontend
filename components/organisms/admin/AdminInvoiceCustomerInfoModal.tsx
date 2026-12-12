"use client";

import { useEffect } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";

/**
 * مودال اطلاعات کاربر — با کلیک روی نام کاربر در فاکتورهای صادر شده باز می‌شود.
 * نام / شماره موبایل / کد ملی — هر کدام موجود نباشد با «—» نمایش داده می‌شود.
 */
export interface InvoiceCustomerInfo {
  name: string;
  phone: string | null;
  nationalCode: string | null;
}

export function AdminInvoiceCustomerInfoModal({
  info,
  onClose,
}: {
  info: InvoiceCustomerInfo | null;
  onClose: () => void;
}) {
  const { t } = useLocale();

  // بستن با Escape
  useEffect(() => {
    if (!info) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [info, onClose]);

  if (!info) return null;

  const rows: { label: string; value: string; ltr?: boolean }[] = [
    { label: t("admin.invoiceCustomerName"), value: info.name || "—" },
    {
      label: t("admin.invoiceCustomerPhone"),
      value: info.phone || "—",
      ltr: true,
    },
    {
      label: t("admin.invoiceCustomerNationalCode"),
      value: info.nationalCode || "—",
      ltr: true,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-xs rounded-3xl bg-white shadow-2xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 p-4 dark:border-white/10">
          <h3 className="text-sm font-morabba-medium text-zinc-800 dark:text-white">
            {t("admin.invoiceCustomerInfoTitle")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <Icon name="x-mark" className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-2.5 p-4">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2.5 dark:bg-zinc-800"
            >
              <span className="shrink-0 text-xs font-dana text-gray-500 dark:text-gray-400">
                {row.label}
              </span>
              <span
                dir={row.ltr ? "ltr" : undefined}
                className="truncate text-sm font-dana-demibold text-zinc-800 dark:text-white"
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
