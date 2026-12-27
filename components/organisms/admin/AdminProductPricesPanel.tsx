"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useAdminProducts } from "@/hooks/queries/use-admin-products";
import { useIsMobileView } from "@/hooks/use-is-mobile-view";
import {
  filterAdminProducts,
  filterAdminProductsByStatus,
  type AdminProductStatusFilter,
} from "@/lib/admin-product-search";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_ACTION_NEUTRAL } from "@/lib/admin-action-button-styles";
import { formatAmountDigits, formatIntegerDigits } from "@/lib/i18n/format";
import type { AdminProductRow } from "@/types/admin-product";

const PRODUCT_STATUS_FILTERS: AdminProductStatusFilter[] = [
  "all",
  "active",
  "pending",
  "inactive",
  "out_of_stock",
];

function productStatusLabel(
  status: AdminProductRow["status"],
  t: (key: string) => string
): string {
  if (status === "active") return t("admin.statusPublished");
  if (status === "inactive") return t("admin.statusUnpublished");
  if (status === "out_of_stock") return t("admin.statusOutOfStock");
  return t("admin.statusPending");
}

/**
 * تغییر قیمت محصولات — فهرست تمام محصولات (همان لیست محصولات) با ستون عملیات
 * «ویرایش قیمت» که به فرم قیمت همان محصول می‌رود.
 */
export function AdminProductPricesPanel() {
  const { t, locale } = useLocale();
  const isMobileView = useIsMobileView();
  const { formatMoneyNoUnit, unitLabel } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<AdminProductStatusFilter>("all");
  const { data: products = [], isLoading } = useAdminProducts();

  const filteredProducts = useMemo(() => {
    const byStatus = filterAdminProductsByStatus(products, statusFilter);
    return filterAdminProducts(byStatus, searchQuery, (status) =>
      productStatusLabel(status, t)
    );
  }, [products, searchQuery, statusFilter, t]);

  function statusFilterLabel(filter: AdminProductStatusFilter): string {
    switch (filter) {
      case "all":
        return t("admin.productsFilterAll");
      case "active":
        return t("admin.statusPublished");
      case "pending":
        return t("admin.statusPending");
      case "inactive":
        return t("admin.statusUnpublished");
      case "out_of_stock":
        return t("admin.statusOutOfStock");
    }
  }

  const columns = [
    {
      key: "name",
      header: t("admin.name"),
      align: "start" as const,
      className:
        "max-lg:w-[36%] max-lg:min-w-0 max-lg:px-2 lg:w-[36%] lg:min-w-0 lg:max-w-[36%] lg:overflow-hidden lg:whitespace-nowrap lg:!ps-4",
      render: (row: AdminProductRow) => (
        <Link
          href={`/admin/product-prices/${row.id}`}
          title={row.name}
          className="block min-w-0 truncate text-orange-300 hover:underline"
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: "sku",
      header: t("admin.priceEditor.skuHeader"),
      align: "center" as const,
      className:
        "hidden lg:table-cell lg:w-[14%] lg:min-w-0 lg:max-w-[14%] lg:overflow-hidden lg:whitespace-nowrap",
      render: (row: AdminProductRow) => (
        <span
          dir="ltr"
          title={row.sku}
          className="mx-auto inline-block max-w-full text-center text-sm tabular-nums lg:whitespace-nowrap"
        >
          {row.sku}
        </span>
      ),
    },
    {
      key: "price",
      header: (
        <>
          <span className="hidden lg:inline">{`${t("admin.price")} (${unitLabel})`}</span>
          <span className="flex flex-col items-center gap-0.5 leading-tight lg:hidden">
            <span>{t("admin.price")}</span>
            <span className="text-[10px] font-dana font-normal text-gray-500 dark:text-gray-400">
              ({unitLabel})
            </span>
          </span>
        </>
      ),
      align: "center" as const,
      className:
        "max-lg:w-[20%] max-lg:min-w-0 max-lg:whitespace-normal max-lg:px-1.5 lg:w-[12%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap",
      render: (row: AdminProductRow) => (
        <>
          <span className="inline-block lg:hidden" dir="ltr">
            {formatAmountDigits(row.price, locale)}
          </span>
          <span className="mx-auto hidden max-w-full text-center lg:inline">
            {formatMoneyNoUnit(row.price)}
          </span>
        </>
      ),
    },
    {
      key: "stock",
      header: t("admin.stock"),
      align: "center" as const,
      className:
        "max-lg:w-[10%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1 max-lg:text-xs lg:w-[7%] lg:whitespace-nowrap",
      render: (row: AdminProductRow) => (
        <span className="mx-auto inline-block tabular-nums">
          {formatIntegerDigits(row.stock, locale)}
        </span>
      ),
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className:
        "max-lg:w-[14%] max-lg:min-w-0 max-lg:px-1 lg:w-[9%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap",
      render: (row: AdminProductRow) => (
        <span className="mx-auto inline-flex max-w-full justify-center">
          <StatusBadge
            status={row.status}
            label={productStatusLabel(row.status, t)}
            className="whitespace-nowrap max-lg:max-w-full max-lg:truncate max-lg:px-1.5 max-lg:py-0.5 max-lg:text-[10px]"
          />
        </span>
      ),
    },
    {
      key: "actions",
      header: t("admin.priceEditor.actionsHeader"),
      align: "center" as const,
      className:
        "max-lg:w-[20%] max-lg:min-w-0 max-lg:px-1 lg:w-[22%] lg:whitespace-nowrap lg:!pe-4",
      render: (row: AdminProductRow) => (
        <Link
          href={`/admin/product-prices/${row.id}`}
          className={`${ADMIN_ACTION_NEUTRAL} whitespace-nowrap`}
        >
          <span className="lg:hidden">
            {t("admin.priceEditor.editPriceShort")}
          </span>
          <span className="hidden lg:inline">
            {t("admin.priceEditor.editPrice")}
          </span>
        </Link>
      ),
    },
  ];

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  return (
    <div
      className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.priceEditor.title")}
        </h2>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={
            isMobileView
              ? t("admin.productsSearchPlaceholderShort")
              : t("admin.productsSearchPlaceholder")
          }
          endAction={
            <AdminBarcodeScanButton
              onScan={(code) => {
                setSearchQuery(code);
                toast.success(t("admin.barcodeScanSuccess"));
              }}
            />
          }
          trailing={
            <AdminPanelSearchStatusFilters
              filters={PRODUCT_STATUS_FILTERS}
              value={statusFilter}
              onChange={setStatusFilter}
              getLabel={statusFilterLabel}
              ariaLabel={t("admin.productsStatusFilter")}
              variant="dropdown"
            />
          }
        />
        <p aria-live="polite" className="sr-only">
          {t("common.updating")}
        </p>
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${statusFilter}-${filteredProducts.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredProducts}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 w-full max-lg:table-fixed lg:table-fixed"
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
