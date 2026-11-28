"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPermissionCreatePanel } from "@/components/organisms/admin/AdminPermissionCreatePanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminPermissionsList,
  useCreateAdminPermission,
} from "@/hooks/queries/use-admin-roles";
import type { MockPermission } from "@/data/mock-panel-data";
import { filterCatalogBySearch } from "@/lib/admin-catalog-search";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

export function AdminPermissionsPanel() {
  const { t } = useLocale();
  const { data: permissions = [], isLoading, isError, refetch } =
    useAdminPermissionsList();
  const create = useCreateAdminPermission();
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const filteredPermissions = useMemo(
    () =>
      filterCatalogBySearch(
        permissions,
        searchQuery,
        (perm) => `${perm.label} ${perm.name} ${perm.guard}`
      ),
    [permissions, searchQuery]
  );

  const columns = useMemo(
    () => [
      {
        key: "label",
        header: t("admin.name"),
        align: "start" as const,
        render: (row: MockPermission) => (
          <span className="inline-block text-orange-300">{row.label}</span>
        ),
      },
      {
        key: "name",
        header: t("admin.permissionName"),
        align: "start" as const,
        render: (row: MockPermission) => (
          <span dir="ltr" className="inline-block tabular-nums text-zinc-700 dark:text-white">
            {row.name}
          </span>
        ),
      },
      {
        key: "guard",
        header: t("admin.guard"),
        align: "center" as const,
        render: (row: MockPermission) => (
          <span dir="ltr" className="inline-block tabular-nums">
            {row.guard}
          </span>
        ),
      },
    ],
    [t]
  );

  if (isLoading) {
    return <AdminLoadingState />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("common.error")}</p>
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

  if (showCreate) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminPermissionCreatePanel
          title={t("admin.createPermissionTitle")}
          submitLabel={t("admin.addPermission")}
          onBack={() => setShowCreate(false)}
          onCreated={() => setShowCreate(false)}
          isDuplicateName={(name) =>
            permissions.some((perm) => perm.name === name)
          }
          onCreate={async (input) => {
            await create.mutateAsync(input);
          }}
          isPending={create.isPending}
        />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.permissions")}
        </h2>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span>{t("admin.addPermission")}</span>
        </button>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.permissionsSearchPlaceholder")}
        />
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${filteredPermissions.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredPermissions}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
