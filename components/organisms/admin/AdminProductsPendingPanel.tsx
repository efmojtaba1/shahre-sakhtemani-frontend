"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useAdminPendingProducts } from "@/hooks/queries/use-admin-products";
import { filterAdminProducts } from "@/lib/admin-product-search";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";
import { formatAmountDigits, formatIntegerDigits } from "@/lib/i18n/format";
import type { AdminProductRow } from "@/types/admin-product";

/**
 * محصولات در انتظار تأیید
 */
export function AdminProductsPendingPanel() {
  const { t, locale } = useLocale();
  const { formatMoney, unitLabel } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const { data: pending = [], isLoading, isFetching } =
    useAdminPendingProducts();

  const filteredPending = useMemo(
    () =>
      filterAdminProducts(pending, searchQuery, () => t("status.pending")),
    [pending, searchQuery, t]
  );

  const columns = [
    {
      key: "name",
      header: t("admin.name"),
      align: "start" as const,
      className:
        "max-lg:w-[45%] max-lg:min-w-0 max-lg:px-2 lg:w-[43%] lg:min-w-0 lg:max-w-[43%] lg:overflow-hidden lg:whitespace-nowrap lg:!ps-4",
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
        "hidden lg:table-cell lg:w-[12%] lg:min-w-0 lg:max-w-[12%] lg:overflow-hidden lg:whitespace-nowrap",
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
        <span className="mx-auto inline-block tabular-nums">{formatIntegerDigits(row.stock, locale)}</span>
      ),
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className:
        "max-lg:w-[20%] max-lg:min-w-0 max-lg:px-1 lg:w-[12%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap",
      render: () => (
        <span className="mx-auto inline-flex max-w-full justify-center">
          <StatusBadge
            status="pending"
            className="whitespace-nowrap max-lg:max-w-full max-lg:truncate max-lg:px-1.5 max-lg:py-0.5 max-lg:text-[10px]"
          />
        </span>
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className:
        "hidden lg:table-cell lg:w-[11%] lg:min-w-[5.75rem] lg:max-w-[11%] lg:overflow-hidden lg:whitespace-nowrap lg:!pe-7",
      render: (row: AdminProductRow) => (
        <Link
          href={`/admin/products/${row.id}/edit`}
          className={`${ADMIN_SECONDARY_ACTION_CLASS} mx-auto max-lg:px-2 max-lg:py-1 max-lg:text-xs`}
        >
          {t("admin.review")}
        </Link>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
        <p className="font-dana text-gray-500">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.pendingCount", { count: pending.length })}
        </h2>
        <Link href="/admin/products" className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </Link>
      </div>

      <div className="shrink-0 space-y-2">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.productsPendingSearchPlaceholder")}
        />
        {isFetching && (
          <p className="text-sm font-dana text-gray-500">{t("common.updating")}</p>
        )}
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${filteredPending.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredPending}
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
