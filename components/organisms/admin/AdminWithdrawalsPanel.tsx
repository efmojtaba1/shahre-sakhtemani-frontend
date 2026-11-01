"use client";

import Link from "next/link";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useAdminWithdrawals,
  useResolveWithdrawal,
} from "@/hooks/queries/use-admin-withdrawals";
import type { MockWithdrawal } from "@/data/mock-panel-data";

/**
 * تأیید/رد برداشت‌ها — React Query
 */
export function AdminWithdrawalsPanel() {
  const { t } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: items = [], isLoading } = useAdminWithdrawals();
  const resolve = useResolveWithdrawal();

  const columns = [
    {
      key: "supplier",
      header: t("admin.withdrawals.supplier"),
      render: (row: MockWithdrawal) => row.supplier_name,
    },
    {
      key: "amount",
      header: t("admin.amount"),
      render: (row: MockWithdrawal) => formatMoney(row.amount),
    },
    {
      key: "status",
      header: t("admin.status"),
      render: (row: MockWithdrawal) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      header: t("common.actions"),
      render: (row: MockWithdrawal) =>
        row.status === "pending" ? (
          <div className="flex gap-2">
            <Button
              className="!py-1 !px-2 !text-xs"
              disabled={resolve.isPending}
              onClick={() =>
                resolve.mutate({ id: row.id, action: "approve" })
              }
            >
              {t("common.approve")}
            </Button>
            <Button
              variant="ghost"
              className="!py-1 !px-2 !text-xs !text-red-500"
              disabled={resolve.isPending}
              onClick={() =>
                resolve.mutate({ id: row.id, action: "reject" })
              }
            >
              {t("common.reject")}
            </Button>
          </div>
        ) : (
          "—"
        ),
    },
  ];

  if (isLoading) {
    return <p className="font-dana text-gray-500">{t("common.loading")}</p>;
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="shrink-0">
        <Link
          href="/admin/financials/analytics"
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          ← {t("dashboard.nav.auditLogs")}
        </Link>
      </div>
      <AdminListWithScrollbarRail snapOnMobile contentKey={`withdrawals-${items.length}`}>
        <DataTable
          columns={columns}
          data={items}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
