"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminCatalogTableActions } from "@/components/molecules/admin/AdminCatalogTableActions";
import { AdminCatalogNameCreateModal } from "@/components/molecules/admin/AdminCatalogNameCreateModal";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import {
  useCreateAttribute,
  useDeleteAttribute,
  useUpdateAttribute,
} from "@/hooks/queries/use-admin-catalog-crud";
import { queryKeys } from "@/lib/query/keys";
import type { MockAttribute } from "@/data/mock-panel-data";
import { filterCatalogBySearch } from "@/lib/admin-catalog-search";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import {
  focusInlineEditInput,
  INLINE_TABLE_EDIT_INPUT_CLASS,
} from "@/lib/admin-inline-edit";

export function AdminAttributesPanel() {
  const { t } = useLocale();
  const router = useRouter();
  const { data: attrs = [], isLoading, isError, refetch } =
    useAdminCatalog<MockAttribute>(
      queryKeys.admin.attributes(),
      "/backend/admin/attributes"
    );
  const create = useCreateAttribute();
  const update = useUpdateAttribute();
  const remove = useDeleteAttribute();
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingAttributeId, setEditingAttributeId] = useState<number | null>(
    null
  );
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  const filteredAttrs = useMemo(
    () =>
      filterCatalogBySearch(attrs, searchQuery, (attr) =>
        [attr.name, String(attr.values_count)].join(" ")
      ),
    [attrs, searchQuery]
  );

  useEffect(() => {
    if (editingAttributeId == null) return;
    focusInlineEditInput(editInputRef.current);
  }, [editingAttributeId]);

  function startEditAttribute(attr: MockAttribute) {
    setEditingAttributeId(attr.id);
    setEditName(attr.name);
    setEditError("");
  }

  function cancelEditAttribute() {
    setEditingAttributeId(null);
    setEditName("");
    setEditError("");
  }

  async function saveEditAttribute(id: number) {
    setEditError("");
    if (!editName.trim()) return;
    try {
      await update.mutateAsync({ id, name: editName.trim() });
      setEditingAttributeId(null);
      setEditName("");
    } catch (err) {
      setEditError(err instanceof Error ? err.message : t("common.error"));
    }
  }

  function openValuesPage(id: number) {
    setEditingAttributeId(null);
    setEditName("");
    setEditError("");
    router.push(`/admin/attributes/${id}`);
  }

  const columns = [
    {
      key: "name",
      header: t("admin.name"),
      align: "start" as const,
      className: "max-lg:min-w-0 w-full",
      render: (r: MockAttribute) => {
        if (editingAttributeId === r.id) {
          return (
            <input
              ref={editInputRef}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void saveEditAttribute(r.id);
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelEditAttribute();
                }
              }}
              className={INLINE_TABLE_EDIT_INPUT_CLASS}
            />
          );
        }
        return (
          <button
            type="button"
            onClick={() => openValuesPage(r.id)}
            className="inline-block cursor-pointer font-dana text-orange-300 hover:underline"
          >
            {r.name}
          </button>
        );
      },
    },
    {
      key: "count",
      header: t("admin.values"),
      align: "center" as const,
      className: "hidden lg:table-cell",
      render: (r: MockAttribute) => (
        <button
          type="button"
          onClick={() => openValuesPage(r.id)}
          className="cursor-pointer text-orange-300 hover:underline"
        >
          {r.values_count}
        </button>
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className:
        "max-lg:w-[1%] max-lg:min-w-[11.5rem] max-lg:px-2 lg:w-[28%] lg:min-w-[11rem] lg:whitespace-nowrap",
      render: (r: MockAttribute) => (
        <AdminCatalogTableActions
          isEditing={editingAttributeId === r.id}
          onSave={() => saveEditAttribute(r.id)}
          onCancel={cancelEditAttribute}
          onEdit={() => startEditAttribute(r)}
          onDelete={() => remove.mutate(r.id)}
          savePending={update.isPending}
          extraActions={[
            {
              label: t("admin.attributeValues.manage"),
              onClick: () => openValuesPage(r.id),
            },
          ]}
          stopRowClick
          fillColumn
          compactMobile
        />
      ),
    },
  ];

  if (isLoading) {
    return <p className="font-dana text-gray-500">{t("common.loading")}</p>;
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

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <AdminCatalogNameCreateModal
        open={showCreate}
        title={t("admin.createAttributeTitle")}
        submitLabel={t("admin.addAttribute")}
        onClose={() => setShowCreate(false)}
        onCreated={() => setShowCreate(false)}
        onCreate={async (name) => {
          await create.mutateAsync({ name });
        }}
        isPending={create.isPending}
      />
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.attributes")}
        </h2>
        {/* موبایل: متن کوتاه دکمهٔ افزودن + دکمهٔ بازگشت سمت چپ آن (فقط موبایل) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <Icon name="plus" className="h-4 w-4 shrink-0" />
            <span className="lg:hidden">{t("common.add")}</span>
            <span className="hidden lg:inline">{t("admin.addAttribute")}</span>
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className={ADMIN_SECONDARY_ACTION_CLASS + " lg:hidden"}
          >
            <AdminBackIcon />
            <span>{t("common.back")}</span>
          </button>
        </div>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.attributesSearchPlaceholder")}
        />
        {editError && (
          <p className="mt-2 text-sm font-dana text-red-500">{editError}</p>
        )}
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${filteredAttrs.length}`}
      >
        <DataTable
          columns={columns}
          data={filteredAttrs}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 lg:min-w-[32rem]"
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
