"use client";

import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { queryKeys } from "@/lib/query/keys";
import type { MockBanner } from "@/data/mock-panel-data";

export function AdminBannersPanel() {
  const { t } = useLocale();
  const { data: banners = [], isLoading } = useAdminCatalog<MockBanner>(
    queryKeys.admin.banners(),
    "/backend/admin/banners"
  );

  const columns = [
    { key: "title", header: t("admin.title"), render: (r: MockBanner) => r.title },
    {
      key: "position",
      header: t("admin.position"),
      render: (r: MockBanner) => r.position,
    },
    {
      key: "active",
      header: t("admin.active"),
      render: (r: MockBanner) => (r.is_active ? t("admin.yes") : t("admin.no")),
    },
  ];

  if (isLoading) {
    return <AdminLoadingState />;
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.banners")}
        </h2>
      </div>
      <AdminListWithScrollbarRail snapOnMobile contentKey={`banners-${banners.length}`}>
        <DataTable
          columns={columns}
          data={banners}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
