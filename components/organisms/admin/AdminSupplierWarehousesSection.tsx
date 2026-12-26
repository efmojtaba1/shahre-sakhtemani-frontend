"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminShippingWarehouses,
  type AdminSupplierWarehouseOverview,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

/**
 * «انبارهای فروشندگان» در پنل ادمین — فقط‌خواندنی.
 *
 * شهر انبار فروشندگان را خودِ فروشنده در پنل خودش ثبت می‌کند؛ ادمین اینجا فقط
 * می‌بیند چه کسی هنوز شهر انبار ثبت نکرده. انبار پلتفرم (فروشگاه شهر ساختمانی)
 * در تب «انبارهای ارسال» (`AdminShippingWarehousesSection`) تنظیم می‌شود.
 */
export function AdminSupplierWarehousesSection({ search = "" }: { search?: string }) {
  const { t } = useLocale();
  const { data, isLoading, isError, refetch } = useAdminShippingWarehouses();

  const suppliers = data?.suppliers ?? [];
  const platformWarehouses = data?.platform ?? [];

  // فروشگاه خودی پلتفرم انبارهایش را زیر supplier_id = null دارد (تب «انبارهای
  // ارسال»)، پس برای این ردیف همان انبارهای پلتفرم نمایش داده می‌شود.
  const warehousesOf = (supplier: AdminSupplierWarehouseOverview) =>
    supplier.is_platform_store
      ? platformWarehouses.map((warehouse) => ({
          id: warehouse.id,
          name: warehouse.name,
          city_id: warehouse.city_id,
          city_name: warehouse.city_name,
          is_default: warehouse.is_default,
        }))
      : supplier.warehouses;

  const readyOf = (supplier: AdminSupplierWarehouseOverview) =>
    supplier.is_platform_store
      ? warehousesOf(supplier).some((warehouse) => warehouse.city_id !== null)
      : supplier.ready;

  const term = search.trim().toLowerCase();
  const visibleSuppliers = term
    ? suppliers.filter((supplier) =>
        [
          supplier.name,
          supplier.city_name ?? "",
          ...warehousesOf(supplier).map((w) => `${w.name} ${w.city_name ?? ""}`),
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term))
      )
    : suppliers;

  if (isLoading) return <AdminLoadingState className="flex-1" />;
  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("admin.shipping.routeLoadError")}</p>
        <button type="button" onClick={() => refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
          {t("admin.shipping.retry")}
        </button>
      </div>
    );
  }

  const supplierColumns = [
    {
      key: "supplier",
      header: t("admin.shipping.originsSupplier"),
      align: "start" as const,
      className: "max-w-[12rem] truncate",
      render: (supplier: AdminSupplierWarehouseOverview) => (
        <span className="block truncate font-dana-medium text-zinc-700 dark:text-white">
          {supplier.name}
        </span>
      ),
    },
    {
      key: "warehouses",
      header: t("admin.shipping.warehouseColumn"),
      align: "center" as const,
      render: (supplier: AdminSupplierWarehouseOverview) =>
        warehousesOf(supplier).length === 0 ? (
          <span className="text-zinc-400 dark:text-zinc-500">{t("admin.shipping.warehouseNone")}</span>
        ) : (
          <div className="flex flex-col items-center gap-1">
            {warehousesOf(supplier).map((warehouse) => (
              <span key={warehouse.id} className="text-xs text-zinc-600 dark:text-zinc-300">
                {warehouse.name} —{" "}
                {warehouse.city_name ?? (
                  <span className="text-zinc-400">{t("admin.shipping.warehouseNoCity")}</span>
                )}
                {warehouse.is_default && (
                  <span className="ms-1 text-[10px] text-orange-500 dark:text-orange-200">
                    ({t("admin.shipping.platformDefaultBadge")})
                  </span>
                )}
              </span>
            ))}
          </div>
        ),
    },
    {
      key: "status",
      header: t("admin.shipping.columnStatus"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (supplier: AdminSupplierWarehouseOverview) =>
        readyOf(supplier) ? (
          <StatusBadge status="approved" label={t("admin.shipping.warehouseReady")} />
        ) : (
          <StatusBadge status="pending" label={t("admin.shipping.warehouseNotReady")} />
        ),
    },
  ];

  return (
    <AdminListWithScrollbarRail
      contentKey={`suppliers-${term}-${visibleSuppliers.length}`}
      scrollableX
      snapOnMobile
    >
      <DataTable
        columns={supplierColumns}
        data={visibleSuppliers}
        dir="rtl"
        scrollable={false}
        keepHeaderWhenEmpty
        emptyMessage={t("common.noData")}
        wrapperClassName="rounded-none border-0"
        tableClassName="min-w-full"
      />
    </AdminListWithScrollbarRail>
  );
}
