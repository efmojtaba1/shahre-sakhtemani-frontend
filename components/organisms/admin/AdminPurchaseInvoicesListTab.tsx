"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { usePurchaseOrders } from "@/hooks/queries/use-admin-finance";
import { normalizeAdminSearchText } from "@/lib/admin-user-search";
import {
  ADMIN_ACTION_NEUTRAL,
} from "@/lib/admin-action-button-styles";
import type { PurchaseOrderRow } from "@/types/admin-accounting";
import { PURCHASE_STATUS_BADGES } from "./PurchaseInvoicesModal";
import { PurchaseInvoiceDetailModal } from "./PurchaseInvoiceDetailModal";

/**
 * تب «خرید» صفحه فاکتورها — همهٔ فاکتورهای خرید با هر تاریخی.
 *
 * قبلاً فاکتورهای خرید فقط در مودال «فاکتورهای خرید امروز» داخل فرم ثبت دیده
 * می‌شدند و فاکتور روزهای قبل از پنل قابل مشاهده نبود.
 */
export function AdminPurchaseInvoicesListTab({ tabs }: { tabs?: ReactNode }) {
  const { t, formatDate, formatDateTime } = useLocale();
  const { formatMoneyNoUnit, unitLabel } = useCurrency();
  const { data, isLoading, isError, refetch } = usePurchaseOrders();
  const [search, setSearch] = useState("");
  const [viewOrderId, setViewOrderId] = useState<number | null>(null);
  const [autoPrint, setAutoPrint] = useState(false);

  const rows = useMemo(() => {
    const term = normalizeAdminSearchText(search.trim());
    const all = data ?? [];
    if (!term) return all;

    return all.filter((row) =>
      normalizeAdminSearchText(
        [
          row.purchase_number,
          row.invoice_number,
          row.supplier?.name,
          row.party?.name,
          row.party?.mobile,
        ]
          .filter(Boolean)
          .join(" ")
      ).includes(term)
    );
  }, [data, search]);

  const openOrder = (id: number, print: boolean) => {
    setAutoPrint(print);
    setViewOrderId(id);
  };

  const columns = [
    {
      key: "purchase_number",
      header: t("admin.orderNumber"),
      align: "start" as const,
      className: "min-w-0 px-1 whitespace-nowrap",
      render: (r: PurchaseOrderRow) => (
        <span className="inline-flex max-w-full flex-col leading-tight">
          <span dir="ltr" className="truncate text-left text-orange-300">
            {r.purchase_number}
          </span>
          <span dir="ltr" className="tabular-nums text-xs text-gray-400 dark:text-gray-500">
            {formatDate(r.created_at)}
          </span>
        </span>
      ),
    },
    {
      key: "party",
      header: t("admin.customer"),
      align: "start" as const,
      className: "min-w-0 px-1 whitespace-nowrap max-lg:hidden",
      render: (r: PurchaseOrderRow) => (
        <span className="inline-block max-w-full truncate">
          {r.party?.name ?? r.supplier?.name ?? "—"}
        </span>
      ),
    },
    {
      key: "invoice_number",
      header: t("admin.purchaseSupplierInvoiceNumber"),
      align: "center" as const,
      className: "min-w-0 px-1 whitespace-nowrap max-lg:hidden",
      render: (r: PurchaseOrderRow) => (
        <span dir="ltr" className="tabular-nums text-xs text-gray-500 dark:text-gray-400">
          {r.invoice_number ?? "—"}
        </span>
      ),
    },
    {
      key: "amount",
      header: `${t("admin.amount")} (${unitLabel})`,
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap",
      render: (r: PurchaseOrderRow) => (
        <span className="tabular-nums">{formatMoneyNoUnit(r.total_amount)}</span>
      ),
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap",
      render: (r: PurchaseOrderRow) => {
        const badge = PURCHASE_STATUS_BADGES[r.status] ?? {
          label: r.status,
          cls: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
        };
        return (
          <span
            className={`badge-center inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-dana-medium ${badge.cls}`}
          >
            {badge.label}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap lg:w-[12rem]",
      render: (r: PurchaseOrderRow) => (
        <div className="flex w-full flex-wrap items-center justify-center gap-1 lg:flex-nowrap">
          <button
            type="button"
            onClick={() => openOrder(r.id, false)}
            className={`${ADMIN_ACTION_NEUTRAL} admin-action-btn--grow min-w-0`}
          >
            {t("admin.view")}
          </button>
          <button
            type="button"
            onClick={() => openOrder(r.id, true)}
            className={`${ADMIN_ACTION_NEUTRAL} admin-action-btn--grow min-w-0`}
          >
            {t("admin.invoicePrintTitle")}
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={search}
          onChange={setSearch}
          placeholder={t("admin.purchaseInvoicesSearchPlaceholder")}
        />
      </div>

      {tabs}

      <PanelLoadState
        isLoading={isLoading}
        isError={isError}
        hasData={!isError}
        onRetry={() => refetch()}
        errorMessageKey="common.error"
      >
        <AdminListWithScrollbarRail
          contentKey={`${search}-${rows.length}`}
          snapOnMobile
        >
          <DataTable<PurchaseOrderRow>
            columns={columns}
            data={rows}
            emptyMessage={t("admin.purchaseInvoicesEmpty")}
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
            compact
            tableClassName="min-w-[32rem] [&_thead_th]:py-3.5"
          />
        </AdminListWithScrollbarRail>
      </PanelLoadState>

      <PurchaseInvoiceDetailModal
        orderId={viewOrderId}
        autoPrint={autoPrint}
        onClose={() => {
          setViewOrderId(null);
          setAutoPrint(false);
        }}
        formatMoney={formatMoneyNoUnit}
        formatDateTime={formatDateTime}
      />
    </>
  );
}
