"use client";

import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useIsMobileView } from "@/hooks/use-is-mobile-view";
import { ensureDigitsForLocale, formatIntegerDigits } from "@/lib/i18n/format";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import type { DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminListExportActions } from "@/components/molecules/admin/AdminListExportActions";
import { Icon } from "@/components/atoms/Icon";
import { api } from "@/lib/api/client";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  downloadAdminTableListExcel,
  downloadAdminTableListPdf,
  openAdminTableListPrintPreview,
  type AdminTableListColumn,
} from "@/lib/admin-table-list-export";
import { useAdminPurchaseList } from "@/hooks/queries/use-admin-purchase-list";
import type { PurchaseListItem } from "@/types/admin-product";
import type { LocaleCode } from "@/types";

/** عنوان ستون برای print/PDF/Excel — جدا از ستون‌های DataTable */
type ExportColumn = AdminTableListColumn<PurchaseListItem>;

const TABLE_CLASS =
  "min-w-0 w-full max-lg:table-fixed lg:min-w-[40rem]";

function variantLabel(item: PurchaseListItem, locale?: LocaleCode): string {
  if (!item.attribute_values?.length) return "—";
  return item.attribute_values
    .map((av) => {
      const value = locale ? ensureDigitsForLocale(av.value, locale) : av.value;
      return `${av.attribute?.name ?? ""}: ${value}`;
    })
    .join("، ");
}

export function AdminPurchaseListPanel() {
  const { t, locale } = useLocale();
  const isMobileView = useIsMobileView();
  const { formatMoney, unitLabel } = useCurrency();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const { data: items = [], isLoading, isError, refetch } = useAdminPurchaseList();
  const [serverExportPending, setServerExportPending] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => {
      const haystack = [
        i.product?.name ?? "",
        i.sku,
        variantLabel(i),
        i.product?.category?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, searchQuery]);

  const columns = useMemo((): DataTableColumn<PurchaseListItem>[] => {
    return [
      {
        key: "name",
        header: t("admin.purchaseListColProduct"),
        render: (row) => (
          <div className="min-w-0">
            <span className="block truncate font-dana-medium text-zinc-700 dark:text-white">
              {row.product?.name ?? "—"}
            </span>
            <span className="block truncate text-xs text-gray-400">
              {row.product?.category?.name}
            </span>
          </div>
        ),
        className: "max-lg:w-[34%] max-lg:min-w-0",
      },
      {
        key: "variant",
        header: t("admin.purchaseListColVariant"),
        render: (row) => (
          <span className="block max-w-[12rem] truncate text-sm text-zinc-600 dark:text-gray-300">
            {variantLabel(row, locale)}
          </span>
        ),
        className: "max-lg:w-[24%] max-lg:min-w-0",
      },
      {
        key: "sku",
        header: t("admin.purchaseListColSku"),
        render: (row) => (
          <span dir="ltr" className="block text-sm text-zinc-600 dark:text-gray-300">
            {row.sku}
          </span>
        ),
        className: "max-lg:w-[18%] max-lg:min-w-0",
      },
      {
        key: "quantity",
        header: t("admin.purchaseListColStock"),
        align: "center",
        render: (row) => (
          <span className="font-dana-demibold text-red-500">{formatIntegerDigits(row.quantity, locale)}</span>
        ),
        className: "max-lg:w-[12%] max-lg:min-w-0 max-lg:whitespace-nowrap",
      },
      {
        key: "reorder_point",
        header: t("admin.purchaseListColReorder"),
        align: "center",
        render: (row) => (
          <span className="font-dana-demibold text-zinc-700 dark:text-white">
            {formatIntegerDigits(row.reorder_point, locale)}
          </span>
        ),
        className: "max-lg:w-[12%] max-lg:min-w-0 max-lg:whitespace-nowrap",
      },
      {
        key: "shortage",
        header: t("admin.purchaseListColShortage"),
        align: "center",
        render: (row) => {
          const shortage = Math.max(0, row.reorder_point - row.quantity);
          return (
            <span className="font-dana-demibold text-orange-500 dark:text-orange-300">
              {shortage > 0 ? `+${shortage}` : "۰"}
            </span>
          );
        },
        className: "max-lg:w-[12%] max-lg:min-w-0 max-lg:whitespace-nowrap",
      },
      {
        key: "price",
        header: t("admin.purchaseListColPrice", { unit: unitLabel }),
        align: "end",
        render: (row) => (
          <span dir="ltr" className="text-sm text-zinc-600 dark:text-gray-300">
            {formatMoney(row.price)}
          </span>
        ),
        className:
          "max-lg:hidden lg:w-[14%] lg:min-w-0 lg:whitespace-nowrap",
      },
    ];
  }, [t, formatMoney, unitLabel, locale]);

  const exportColumns = useMemo((): ExportColumn[] => {
    return [
      {
        header: t("admin.purchaseListColProduct"),
        value: (r) => r.product?.name ?? "—",
      },
      {
        header: t("admin.purchaseListColCategory"),
        value: (r) => r.product?.category?.name ?? "—",
      },
      {
        header: t("admin.purchaseListColVariant"),
        value: (r) => variantLabel(r, locale),
      },
      {
        header: t("admin.purchaseListColSku"),
        value: (r) => r.sku,
      },
      {
        header: t("admin.purchaseListColStock"),
        value: (r) => formatIntegerDigits(r.quantity, locale),
        align: "center",
      },
      {
        header: t("admin.purchaseListColReorder"),
        value: (r) => formatIntegerDigits(r.reorder_point, locale),
        align: "center",
      },
      {
        header: t("admin.purchaseListColShortage"),
        value: (r) =>
          formatIntegerDigits(Math.max(0, r.reorder_point - r.quantity), locale),
        align: "center",
      },
      {
        header: t("admin.purchaseListColPrice", { unit: unitLabel }),
        value: (r) => formatMoney(r.price),
      },
    ];
  }, [t, formatMoney, unitLabel, locale]);

  const printLabels = useMemo(
    () => ({
      title: t("admin.purchaseListPrintTitle"),
      metaLine: t("admin.purchaseListPrintAt", {
        date: new Intl.DateTimeFormat("fa-IR", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }).format(new Date()),
      }),
      empty: t("common.noData"),
      printNow: t("admin.printProductsNow"),
      previewHint: t("admin.printProductsPreviewHint"),
    }),
    [t]
  );

  function handlePrintList() {
    openAdminTableListPrintPreview(filtered, exportColumns, printLabels, locale);
  }

  function handleExportPdf() {
    void downloadAdminTableListPdf(
      filtered,
      exportColumns,
      printLabels,
      locale,
      "purchase-list"
    );
  }

  function handleExportExcel() {
    downloadAdminTableListExcel(
      filtered,
      exportColumns,
      { title: printLabels.title, empty: printLabels.empty },
      "purchase-list.xlsx"
    );
  }

  /**
   * خروجی کامل از سرور: روت `admin/purchase-list/export` کل اقلام زیر نقطه
   * سفارش را برمی‌گرداند (نه فقط صفحه بارگذاری‌شده در جدول).
   */
  async function handleExportServer() {
    setServerExportPending(true);
    try {
      const res = await api.get("/admin/purchase-list/export", {
        params: { only_active: true },
        responseType: "blob",
      });
      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `purchase-list-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error(t("admin.purchaseListServerExportError"));
    } finally {
      setServerExportPending(false);
    }
  }

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("admin.purchaseListLoadError")}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  const totalShortage = filtered.reduce(
    (sum, i) => sum + Math.max(0, i.reorder_point - i.quantity),
    0
  );

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 max-lg:flex-nowrap max-lg:gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white max-lg:text-base">
            {t("admin.purchaseListTitle")}
          </h2>
          <p className="mt-0.5 text-xs font-dana text-gray-400 max-lg:hidden">
            {t("admin.purchaseListSubtitle", {
              count: formatIntegerDigits(filtered.length, locale),
              shortage: formatIntegerDigits(totalShortage, locale),
            })}
          </p>
        </div>
        <AdminListExportActions
          disabled={filtered.length === 0}
          onPrint={handlePrintList}
          onExportPdf={handleExportPdf}
          onExportExcel={handleExportExcel}
          printAriaLabel={t("admin.printPurchaseList")}
        />
        <button
          type="button"
          onClick={() => void handleExportServer()}
          disabled={serverExportPending}
          className={`${ADMIN_SECONDARY_ACTION_CLASS} max-lg:justify-center max-lg:px-2.5`}
          aria-label={t("admin.purchaseListServerExport")}
          title={t("admin.purchaseListServerExport")}
        >
          <Icon name="table-color" className="h-4 w-4 shrink-0" />
          <span className="hidden lg:inline">
            {serverExportPending ? t("common.loading") : t("admin.purchaseListServerExport")}
          </span>
        </button>
      </div>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.purchaseListSearchPlaceholder")}
        />
      </div>
      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${filtered.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage={
            searchQuery
              ? t("admin.purchaseListEmptySearch")
              : isMobileView
                ? t("admin.purchaseListEmptyMobile")
                : t("admin.purchaseListEmpty")
          }
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName={TABLE_CLASS}
          onRowClick={(row) =>
            row.product ? router.push(`/admin/products/${row.product.id}`) : undefined
          }
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
