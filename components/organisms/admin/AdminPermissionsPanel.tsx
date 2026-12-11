"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPermissionCreatePanel } from "@/components/organisms/admin/AdminPermissionCreatePanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminPermissionsList,
  useCreateAdminPermission,
  useDeleteAdminPermission,
  useUpdateAdminPermission,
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
  const update = useUpdateAdminPermission();
  const remove = useDeleteAdminPermission();
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingPermission, setEditingPermission] = useState<MockPermission | null>(null);

  const filteredPermissions = useMemo(
    () =>
      filterCatalogBySearch(
        permissions,
        searchQuery,
        (perm) => `${perm.label} ${perm.name}`
      ),
    [permissions, searchQuery]
  );

  const columns = [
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
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className:
        "max-lg:w-[1%] max-lg:min-w-[9.5rem] max-lg:px-2 lg:w-[28%] lg:min-w-[11rem] lg:whitespace-nowrap",
      render: (row: MockPermission) => (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setEditingPermission(row)}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {t("common.edit")}
          </button>
          <button
            type="button"
            onClick={() => remove.mutate(row.id)}
            disabled={remove.isPending}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {t("common.delete")}
          </button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return <AdminPanelLoading />;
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

  if (showCreate || editingPermission) {
    const isEdit = editingPermission != null;
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminPermissionCreatePanel
          title={
            isEdit
              ? t("admin.editPermissionTitle")
              : t("admin.createPermissionTitle")
          }
          submitLabel={isEdit ? t("common.save") : t("admin.addPermission")}
          initial={editingPermission ?? undefined}
          onBack={() => {
            setShowCreate(false);
            setEditingPermission(null);
          }}
          onCreated={() => {
            setShowCreate(false);
            setEditingPermission(null);
          }}
          isDuplicateName={(name) =>
            permissions.some(
              (perm) => perm.name === name && perm.id !== editingPermission?.id
            )
          }
          onCreate={async (input) => {
            if (editingPermission) {
              await update.mutateAsync({ id: editingPermission.id, payload: input });
            } else {
              await create.mutateAsync(input);
            }
          }}
          isPending={create.isPending || update.isPending}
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
        {remove.isError && (
          <p className="mt-2 text-sm font-dana text-red-500">
            {remove.error instanceof Error ? remove.error.message : t("common.error")}
          </p>
        )}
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
