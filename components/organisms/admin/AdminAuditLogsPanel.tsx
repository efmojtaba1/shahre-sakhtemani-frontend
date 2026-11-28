"use client";

import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { queryKeys } from "@/lib/query/keys";
import type { MockAuditLog } from "@/data/mock-panel-data";

export function AdminAuditLogsPanel() {
  const { t, formatDateTime } = useLocale();
  const { data: logs = [], isLoading } = useAdminCatalog<MockAuditLog>(
    queryKeys.admin.auditLogs(),
    "/backend/admin/audit-logs"
  );

  const columns = [
    {
      key: "action",
      header: t("admin.auditAction"),
      render: (row: MockAuditLog) => row.action,
    },
    {
      key: "user",
      header: t("admin.auditUser"),
      render: (row: MockAuditLog) => (
        <span dir="ltr" className="text-xs">
          {row.user}
        </span>
      ),
    },
    {
      key: "entity",
      header: t("admin.auditEntity"),
      render: (row: MockAuditLog) => row.entity,
    },
    {
      key: "date",
      header: t("admin.auditTime"),
      render: (row: MockAuditLog) => formatDateTime(row.created_at),
    },
  ];

  if (isLoading) {
    return <AdminLoadingState />;
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.auditLogs")}
        </h2>
      </div>
      <AdminListWithScrollbarRail snapOnMobile contentKey={`audit-logs-${logs.length}`}>
        <DataTable
          columns={columns}
          data={logs}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
