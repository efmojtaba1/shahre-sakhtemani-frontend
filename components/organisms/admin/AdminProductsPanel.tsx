"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { Icon } from "@/components/atoms/Icon";
import { BarcodeImage } from "@/components/atoms/BarcodeImage";
import { CheckListIcon } from "@/components/atoms/icons/CheckListIcon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useAdminProducts } from "@/hooks/queries/use-admin-products";
import {
  filterAdminProducts,
  filterAdminProductsByStatus,
  type AdminProductStatusFilter,
} from "@/lib/admin-product-search";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  downloadAdminProductsExcel,
  downloadAdminProductsPdf,
} from "@/lib/admin-export-products";
import { printAdminProductsList } from "@/lib/admin-print-products";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { formatAmountDigits } from "@/lib/i18n/format";
import type { AdminProductRow } from "@/types/admin-product";

/** هم‌تراز با دکمه «محصول جدید» — بدون حاشیه/رینگ */
const ADMIN_PRINT_ICON_BTN_CLASS =
  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl py-2 text-orange-300 transition-colors hover:text-orange-400 focus:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-40 dark:text-orange-200 dark:hover:text-orange-100";

const ADMIN_EXPORT_ACTION_BTN_CLASS = `${ADMIN_SECONDARY_ACTION_CLASS} max-lg:justify-center max-lg:px-2.5`;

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
 * لیست محصولات ادمین — React Query + Prisma
 */
export function AdminProductsPanel() {
  const { t, locale, formatDateTime } = useLocale();
  const { formatMoney, unitLabel } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<AdminProductStatusFilter>("all");
  const [exportError, setExportError] = useState("");
  const { data: products = [], isLoading, isFetching } = useAdminProducts();

  const filteredProducts = useMemo(() => {
    const byStatus = filterAdminProductsByStatus(products, statusFilter);
    return filterAdminProducts(byStatus, searchQuery, (status) =>
      productStatusLabel(status, t)
    );
  }, [products, searchQuery, statusFilter, t]);

  const exportLabels = useMemo(() => {
    const exportedAt = t("admin.printProductsAt", {
      date: formatDateTime(new Date()),
    });
    return {
      title: t("admin.printProductsTitle"),
      name: t("admin.name"),
      sku: "SKU",
      price: t("admin.price"),
      stock: t("admin.stock"),
      status: t("admin.status"),
      barcode: t("admin.barcode"),
      empty: t("common.noData"),
      exportedAt,
      metaLine: exportedAt,
    };
  }, [t, formatDateTime]);

  const exportDisabled = filteredProducts.length === 0;
  const statusLabelFn = (status: AdminProductRow["status"]) =>
    productStatusLabel(status, t);

  const previewLabels = useMemo(
    () => ({
      ...exportLabels,
      metaLine: exportLabels.exportedAt,
      printNow: t("admin.printProductsNow"),
      previewHint: t("admin.printProductsPreviewHint"),
    }),
    [exportLabels, t]
  );

  async function handleExportPdf() {
    setExportError("");
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      await downloadAdminProductsPdf(
        filteredProducts,
        {
          ...previewLabels,
          exportedAt: exportLabels.exportedAt,
        },
        locale,
        statusLabelFn,
        formatMoney,
        `products-${stamp}.pdf`
      );
    } catch (err) {
      console.error(err);
      setExportError(t("admin.exportProductsPdfError"));
    }
  }

  function handleExportExcel() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadAdminProductsExcel(
      filteredProducts,
      exportLabels,
      locale,
      statusLabelFn,
      formatMoney,
      `products-${stamp}.xlsx`
    );
  }

  function handlePrintList() {
    printAdminProductsList(
      filteredProducts,
      previewLabels,
      locale,
      statusLabelFn,
      formatMoney
    );
  }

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
      key: "barcode",
      header: t("admin.barcode"),
      align: "start" as const,
      className:
        "hidden lg:table-cell lg:w-[20%] lg:min-w-0 lg:max-w-[20%] lg:px-3 lg:py-2",
      render: (row: AdminProductRow) =>
        row.barcode ? (
          <BarcodeImage
            value={row.barcode}
            height={30}
            width={1.4}
            fontSize={9}
            className="inline-block max-w-[170px]"
          />
        ) : (
          <span
            dir="ltr"
            className="inline-block font-dana tabular-nums text-zinc-500 dark:text-gray-400 lg:text-xs"
          >
            —
          </span>
        ),
    },
    {
      key: "name",
      header: t("admin.name"),
      align: "start" as const,
      className:
        "max-lg:w-[45%] max-lg:min-w-0 max-lg:px-2 lg:w-[46%] lg:min-w-0 lg:max-w-[46%] lg:overflow-hidden lg:whitespace-nowrap lg:!ps-4",
      render: (row: AdminProductRow) => (
        <Link
          href={`/admin/products/${row.id}/edit`}
          title={row.name}
          className="text-orange-300 hover:underline max-lg:block max-lg:max-w-full max-lg:truncate lg:block lg:min-w-0 lg:max-w-full lg:truncate lg:whitespace-nowrap"
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: "sku",
      header: "SKU",
      align: "center" as const,
      className:
        "hidden lg:table-cell lg:w-[16%] lg:min-w-0 lg:max-w-[16%] lg:overflow-hidden lg:whitespace-nowrap",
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
          <span className="hidden lg:inline">{t("admin.price")}</span>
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
        "max-lg:w-[22%] max-lg:min-w-0 max-lg:whitespace-normal max-lg:px-1.5 lg:w-[14%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap",
      render: (row: AdminProductRow) => (
        <>
          <span className="inline-block lg:hidden" dir="ltr">
            {formatAmountDigits(row.price, locale)}
          </span>
          <span className="mx-auto hidden max-w-full text-center lg:inline">
            {formatMoney(row.price)}
          </span>
        </>
      ),
    },
    {
      key: "stock",
      header: t("admin.stock"),
      align: "center" as const,
      className:
        "max-lg:w-[13%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1 max-lg:text-xs lg:w-[8%] lg:whitespace-nowrap",
      render: (row: AdminProductRow) => (
        <span className="mx-auto inline-block tabular-nums">{row.stock}</span>
      ),
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className:
        "max-lg:w-[20%] max-lg:min-w-0 max-lg:px-1 lg:w-[10%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:!pe-7",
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
  ];

  if (isLoading) {
    return (
      <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
        <p className="font-dana text-gray-500">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("dashboard.nav.products")}
          </h2>
          {exportError && (
            <p className="mt-1 text-xs font-dana text-red-500">{exportError}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrintList}
            disabled={exportDisabled}
            className={ADMIN_PRINT_ICON_BTN_CLASS}
            aria-label={t("admin.printProductsList")}
            title={t("admin.printProductsList")}
          >
            <CheckListIcon className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportDisabled}
            className={ADMIN_EXPORT_ACTION_BTN_CLASS}
            aria-label={t("admin.exportProductsPdf")}
            title={t("admin.exportProductsPdf")}
          >
            <Icon name="document-text" className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">{t("admin.exportProductsPdf")}</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exportDisabled}
            className={ADMIN_EXPORT_ACTION_BTN_CLASS}
            aria-label={t("admin.exportProductsExcel")}
            title={t("admin.exportProductsExcel")}
          >
            <Icon name="layout-list" className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">{t("admin.exportProductsExcel")}</span>
          </button>
          <Link href="/admin/products/new" className={ADMIN_SECONDARY_ACTION_CLASS}>
            <Icon name="plus" className="h-4 w-4 shrink-0" />
            <span>{t("admin.newProduct")}</span>
          </Link>
        </div>
      </div>

      <div className="shrink-0 space-y-2">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <AdminPanelSearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={t("admin.productsSearchPlaceholder")}
              trailing={
                <AdminPanelSearchStatusFilters
                  filters={PRODUCT_STATUS_FILTERS}
                  value={statusFilter}
                  onChange={setStatusFilter}
                  getLabel={statusFilterLabel}
                  ariaLabel={t("admin.productsStatusFilter")}
                />
              }
            />
          </div>
          <AdminBarcodeScanButton
            size="lg"
            onScan={(code) => {
              setSearchQuery(code);
              toast.success(t("admin.barcodeScanSuccess"));
            }}
          />
        </div>
        {isFetching && (
          <p className="text-sm font-dana text-gray-500">{t("common.updating")}</p>
        )}
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${statusFilter}-${filteredProducts.length}`}
      >
        <DataTable
          columns={columns}
          data={filteredProducts}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 w-full max-lg:table-fixed lg:table-fixed lg:min-w-0 lg:[&_th:first-child]:!ps-4 lg:[&_td:first-child]:!ps-4 lg:[&_th:last-child]:!pe-7 lg:[&_td:last-child]:!pe-7"
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
