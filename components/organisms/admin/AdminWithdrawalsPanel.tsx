"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_FORM_LABEL_CLASS } from "@/lib/admin-form-label-styles";
import { toApiError } from "@/lib/api/client";
import {
  useAdminWithdrawals,
  useResolveWithdrawal,
} from "@/hooks/queries/use-admin-withdrawals";
import type { MockWithdrawal } from "@/data/mock-panel-data";

const STATUS_FILTERS = ["all", "pending", "paid", "rejected"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

const REJECT_REASON_MIN_LENGTH = 10;

type PendingAction = {
  item: MockWithdrawal;
  action: "approve" | "reject";
};

function WithdrawalActionModal({
  pending,
  onClose,
}: {
  pending: PendingAction;
  onClose: () => void;
}) {
  const { t, formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const resolve = useResolveWithdrawal();
  const [referenceNumber, setReferenceNumber] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [error, setError] = useState("");
  const isApprove = pending.action === "approve";

  async function submit() {
    setError("");
    if (isApprove) {
      try {
        await resolve.mutateAsync({ id: pending.item.id, action: "approve", reference_number: referenceNumber.trim() });
        toast.success(t("admin.withdrawals.resolved"));
        onClose();
      } catch (e) {
        toast.error(toApiError(e).message);
      }
      return;
    }
    const reason = rejectReason.trim();
    if (reason.length < REJECT_REASON_MIN_LENGTH) {
      setError(t("admin.withdrawals.rejectReasonHint"));
      return;
    }
    try {
      await resolve.mutateAsync({ id: pending.item.id, action: "reject", admin_message: reason });
      toast.success(t("admin.withdrawals.resolved"));
      onClose();
    } catch (e) {
      toast.error(toApiError(e).message);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label={t("common.close")}
        disabled={resolve.isPending}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />
      <div className="relative z-10 flex w-full max-w-md flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-zinc-800">
        <h3 className="font-dana-demibold text-sm text-zinc-700 dark:text-white">
          {isApprove ? t("admin.withdrawals.approveTitle") : t("admin.withdrawals.rejectTitle")}
        </h3>
        <div className="flex flex-col gap-1 rounded-xl bg-gray-50 p-3 text-sm dark:bg-white/5">
          <span className="font-dana text-zinc-700 dark:text-white">{pending.item.supplier_name}</span>
          <span className="font-dana text-zinc-500 dark:text-zinc-400">{formatMoney(pending.item.amount)}</span>
          <span className="font-dana text-xs text-zinc-500 dark:text-zinc-400">{formatDateTime(pending.item.created_at)}</span>
        </div>
        {isApprove ? (
          <label className="flex flex-col gap-1.5">
            <span className={ADMIN_FORM_LABEL_CLASS}>{t("admin.withdrawals.referenceNumber")}</span>
            <input
              dir="ltr"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              maxLength={100}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-white/10 dark:bg-zinc-900 dark:text-white"
            />
          </label>
        ) : (
          <label className="flex flex-col gap-1.5">
            <span className={ADMIN_FORM_LABEL_CLASS}>
              {t("admin.withdrawals.rejectReason")} ({t("admin.withdrawals.rejectReasonHint")})
            </span>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-white/10 dark:bg-zinc-900 dark:text-white"
            />
          </label>
        )}
        {error ? <p className="text-xs font-dana text-red-500">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={resolve.isPending} className={ADMIN_SECONDARY_ACTION_CLASS}>
            {t("common.cancel")}
          </button>
          <Button
            variant={isApprove ? "primary" : "ghost"}
            className={isApprove ? undefined : "!text-red-500"}
            disabled={resolve.isPending || (isApprove && !referenceNumber.trim())}
            onClick={submit}
          >
            {isApprove ? t("common.approve") : t("common.reject")}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * تأیید/رد برداشت‌ها — React Query
 */
export function AdminWithdrawalsPanel() {
  const { t, formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: items = [], isLoading, isError, refetch } = useAdminWithdrawals();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [pending, setPending] = useState<PendingAction | null>(null);

  const visibleItems = filter === "all" ? items : items.filter((row) => row.status === filter);

  const columns = [
    {
      key: "supplier",
      header: t("admin.withdrawals.supplier"),
      render: (row: MockWithdrawal) => (
        <div className="flex flex-col">
          <span>{row.supplier_name}</span>
          {row.phone ? (
            <span dir="ltr" className="text-xs text-zinc-500 dark:text-zinc-400">
              {row.phone}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "amount",
      header: t("admin.amount"),
      render: (row: MockWithdrawal) => formatMoney(row.amount),
    },
    {
      key: "account",
      header: t("admin.withdrawals.account"),
      render: (row: MockWithdrawal) => (
        <span dir="ltr" className="text-xs">
          {row.account || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: t("admin.status"),
      render: (row: MockWithdrawal) => <StatusBadge status={row.status} />,
    },
    {
      key: "reference",
      header: t("admin.withdrawals.reference"),
      render: (row: MockWithdrawal) => (
        <span dir="ltr" className="text-xs">
          {row.reference_number || "—"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: t("admin.withdrawals.createdAt"),
      render: (row: MockWithdrawal) => formatDateTime(row.created_at),
    },
    {
      key: "actions",
      header: t("common.actions"),
      render: (row: MockWithdrawal) =>
        row.status === "pending" ? (
          <div className="flex gap-2">
            <Button
              className="!py-1 !px-2 !text-xs"
              onClick={() => setPending({ item: row, action: "approve" })}
            >
              {t("common.approve")}
            </Button>
            <Button
              variant="ghost"
              className="!py-1 !px-2 !text-xs !text-red-500"
              onClick={() => setPending({ item: row, action: "reject" })}
            >
              {t("common.reject")}
            </Button>
          </div>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <PanelLoadState
      fill
      isLoading={isLoading}
      isError={isError}
      hasData={items.length > 0}
      onRetry={() => refetch()}
      emptyMessage={t("common.noData")}
    >
      <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin/financials/analytics"
            className="text-sm font-dana text-orange-300 hover:underline"
          >
            ← {t("admin.financialAnalytics")}
          </Link>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as StatusFilter)}
            className="rounded-lg border border-gray-200 px-2 py-1.5 text-sm font-dana dark:border-white/10 dark:bg-zinc-800 dark:text-white"
          >
            {STATUS_FILTERS.map((value) => (
              <option key={value} value={value}>
                {t(`admin.withdrawals.filter.${value}`)}
              </option>
            ))}
          </select>
        </div>
        <AdminListWithScrollbarRail snapOnMobile contentKey={`withdrawals-${filter}-${visibleItems.length}`}>
          <DataTable
            columns={columns}
            data={visibleItems}
            emptyMessage={t("common.noData")}
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
        {pending ? <WithdrawalActionModal pending={pending} onClose={() => setPending(null)} /> : null}
      </div>
    </PanelLoadState>
  );
}
