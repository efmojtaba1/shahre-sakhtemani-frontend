"use client";

import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useAdminPendingProducts,
  useApproveAdminProduct,
  useRejectAdminProduct,
} from "@/hooks/queries/use-admin-products";
import { filterAdminProducts } from "@/lib/admin-product-search";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import { formatAmountDigits, formatIntegerDigits } from "@/lib/i18n/format";
import type { AdminProductRow } from "@/types/admin-product";

const APPROVE_BUTTON_CLASS =
  "cursor-pointer rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-dana-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 max-lg:px-2";

function parseReasons(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * محصولات در انتظار تأیید تامین‌کننده‌ها — تایید یا رد با ذکر دلیل
 */
export function AdminProductsPendingPanel() {
  const { t, locale } = useLocale();
  const { formatMoney, unitLabel } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const [rejectTarget, setRejectTarget] = useState<AdminProductRow | null>(null);
  const [reasonsText, setReasonsText] = useState("");
  const [reasonsError, setReasonsError] = useState("");
  const { data: pending = [], isLoading, isFetching } =
    useAdminPendingProducts();
  const approve = useApproveAdminProduct();
  const reject = useRejectAdminProduct();

  const filteredPending = useMemo(
    () =>
      filterAdminProducts(pending, searchQuery, () => t("status.pending")),
    [pending, searchQuery, t]
  );

  function closeRejectModal() {
    setRejectTarget(null);
    setReasonsText("");
    setReasonsError("");
  }

  async function handleApprove(row: AdminProductRow) {
    try {
      await approve.mutateAsync(row.id);
      toast.success(t("admin.productApproved"));
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  async function handleRejectSubmit() {
    if (!rejectTarget) return;
    const reasons = parseReasons(reasonsText);
    if (reasons.length === 0) {
      setReasonsError(t("admin.productRejectRequired"));
      return;
    }
    try {
      await reject.mutateAsync({ id: rejectTarget.id, reasons });
      toast.success(t("admin.productRejected"));
      closeRejectModal();
    } catch (err) {
      setReasonsError(toApiError(err).message);
    }
  }

  const columns = [
    {
      key: "name",
      header: t("admin.name"),
      align: "start" as const,
      className:
        "max-lg:w-[30%] max-lg:min-w-0 max-lg:px-2 lg:w-[28%] lg:min-w-0 lg:max-w-[28%] lg:overflow-hidden lg:whitespace-nowrap lg:!ps-4",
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
      key: "supplier",
      header: t("admin.productSupplier"),
      align: "start" as const,
      className:
        "hidden lg:table-cell lg:w-[13%] lg:min-w-0 lg:max-w-[13%] lg:overflow-hidden lg:whitespace-nowrap",
      render: (row: AdminProductRow) => (
        <span title={row.supplier_name ?? ""} className="block truncate">
          {row.supplier_name ?? "—"}
        </span>
      ),
    },
    {
      key: "sku",
      header: "SKU",
      align: "center" as const,
      className:
        "hidden lg:table-cell lg:w-[10%] lg:min-w-0 lg:max-w-[10%] lg:overflow-hidden lg:whitespace-nowrap",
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
        "max-lg:w-[20%] max-lg:min-w-0 max-lg:whitespace-normal max-lg:px-1.5 lg:w-[11%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap",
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
        "max-lg:w-[11%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1 max-lg:text-xs lg:w-[7%] lg:whitespace-nowrap",
      render: (row: AdminProductRow) => (
        <span className="mx-auto inline-block tabular-nums">{formatIntegerDigits(row.stock, locale)}</span>
      ),
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className:
        "max-lg:w-[12%] max-lg:min-w-0 max-lg:px-1 lg:w-[10%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap",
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
        "max-lg:w-[17%] max-lg:min-w-0 max-lg:px-1 lg:w-[21%] lg:min-w-[12rem] lg:max-w-[21%] lg:overflow-hidden lg:whitespace-nowrap lg:!pe-7",
      render: (row: AdminProductRow) => (
        <div className="mx-auto flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => handleApprove(row)}
            disabled={approve.isPending}
            className={APPROVE_BUTTON_CLASS}
          >
            {t("admin.productApprove")}
          </button>
          <button
            type="button"
            onClick={() => {
              setRejectTarget(row);
              setReasonsText("");
              setReasonsError("");
            }}
            className={`${ADMIN_SECONDARY_ACTION_CLASS} max-lg:px-2 max-lg:py-1 max-lg:text-xs`}
          >
            {t("admin.productReject")}
          </button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <AdminPanelLoading />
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
        {/*
          فضای خط «در حال بروزرسانی» همیشه رزرو است و فقط متن پنهان/پیدا
          می‌شود؛ وگرنه ظاهر و ناپدید شدنش لیست زیرش را بالا/پایین می‌برد.
        */}
        <p
          aria-live="polite"
          className={`text-sm font-dana text-gray-500 ${isFetching ? "" : "invisible"}`}
        >
          {t("common.updating")}
        </p>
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

      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={t("admin.productRejectTitle")}
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-800">
            <div className="space-y-1">
              <h3 className="font-morabba-medium text-zinc-700 dark:text-white">
                {t("admin.productRejectTitle")}
              </h3>
              <p className="text-sm font-dana text-gray-500">{rejectTarget.name}</p>
            </div>
            <p className="text-xs font-dana text-gray-500">{t("admin.productRejectHint")}</p>
            <textarea
              value={reasonsText}
              onChange={(e) => {
                setReasonsText(e.target.value);
                setReasonsError("");
              }}
              rows={5}
              className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm font-dana text-zinc-700 outline-none focus:border-orange-300 dark:border-white/15 dark:bg-zinc-900 dark:text-white"
            />
            {reasonsError && <p className="text-sm font-dana text-red-500">{reasonsError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={closeRejectModal} className={ADMIN_SECONDARY_ACTION_CLASS}>
                {t("common.cancel")}
              </button>
              <button
                type="button"
                onClick={handleRejectSubmit}
                disabled={reject.isPending}
                className="cursor-pointer rounded-xl bg-red-500 px-4 py-2 text-sm font-dana-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {t("admin.productRejectConfirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
