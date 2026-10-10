"use client";

import { useEffect } from "react";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import type { DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatAmountDigits } from "@/lib/i18n/format";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import type { AdminSupplierShipmentItem } from "@/types/admin-order";

const TABLE_CLASS = "min-w-0 w-full max-lg:table-fixed lg:min-w-0";

/**
 * مودال «اقلام سفارش» — اقلام یک مرسولهٔ تأمین‌کننده
 * با همان استایل جدول اقلام سفارش (اسکرول‌بار ریلی کنارش).
 */
export function AdminShipmentItemsModal({
  open,
  title,
  subtitle,
  items,
  onClose,
}: {
  open: boolean;
  title: string;
  subtitle?: string | null;
  items: AdminSupplierShipmentItem[];
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  const { convert } = useCurrency();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const columns: DataTableColumn<AdminSupplierShipmentItem & { id: number }>[] = [
    {
      key: "name",
      header: t("admin.orderItemName"),
      align: "start",
      className:
        "max-lg:w-[38%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs",
      render: (row) => (
        <span className="block min-w-0 truncate">
          {row.name}
          {row.variation_name ? (
            <span className="block truncate text-[11px] text-gray-400">
              {row.variation_name}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "unit_price",
      header: t("admin.orderItemUnitPrice"),
      align: "center",
      className:
        "max-lg:w-[22%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs max-lg:whitespace-nowrap",
      render: (row) => (
        <span dir="ltr" className="inline-block tabular-nums max-lg:text-xs">
          {formatAmountDigits(convert(row.unit_price), locale)}
        </span>
      ),
    },
    {
      key: "quantity",
      header: t("admin.orderItemQty"),
      align: "center",
      className:
        "max-lg:w-[14%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2 max-lg:text-xs",
      render: (row) => (
        <span dir="ltr" className="inline-block tabular-nums max-lg:text-xs">
          {row.quantity}
        </span>
      ),
    },
    {
      key: "line_total",
      header: t("admin.orderItemLineTotal"),
      align: "center",
      className:
        "max-lg:w-[26%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs max-lg:whitespace-nowrap",
      render: (row) => (
        <span dir="ltr" className="inline-block tabular-nums max-lg:text-xs">
          {formatAmountDigits(convert(row.unit_price * row.quantity), locale)}
        </span>
      ),
    },
  ];

  const rows = items.map((item, index) => ({ ...item, id: index }));

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-shipment-items-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label={t("common.close")}
        onClick={onClose}
      />
      <div
        className="relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <div className="min-w-0">
            <h3
              id="admin-shipment-items-title"
              className="truncate font-dana-demibold text-sm text-zinc-700 dark:text-white"
            >
              {title}
            </h3>
            {subtitle ? (
              <p className="truncate text-xs font-dana text-gray-400">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.close")}</span>
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 p-4">
          <p className="shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.supplierShipmentItems")}
          </p>
          <AdminListWithScrollbarRail contentKey={`shipment-items-${rows.length}`}>
            <DataTable
              columns={columns}
              data={rows}
              emptyMessage={t("common.noData")}
              align="start"
              scrollable={false}
              stickyHeader
              compact
              tableClassName={TABLE_CLASS}
              wrapperClassName="rounded-none border-0"
            />
          </AdminListWithScrollbarRail>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {t("common.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
