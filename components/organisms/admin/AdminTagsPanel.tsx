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
  useCreateTag,
  useDeleteTag,
  useUpdateTag,
} from "@/hooks/queries/use-admin-catalog-crud";
import { queryKeys } from "@/lib/query/keys";
import type { MockTag } from "@/data/mock-panel-data";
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

export function AdminTagsPanel() {
  const { t } = useLocale();
  const router = useRouter();
  const { data: tags = [], isLoading, isError, refetch } = useAdminCatalog<MockTag>(
    queryKeys.admin.tags(),
    "/backend/admin/tags"
  );
  const create = useCreateTag();
  const update = useUpdateTag();
  const remove = useDeleteTag();
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  const filteredTags = useMemo(
    () => filterCatalogBySearch(tags, searchQuery, (tag) => tag.name),
    [tags, searchQuery]
  );

  useEffect(() => {
    if (editingTagId == null) return;
    focusInlineEditInput(editInputRef.current);
  }, [editingTagId]);

  function startEditTag(tag: MockTag) {
    setEditingTagId(tag.id);
    setEditName(tag.name);
    setEditError("");
  }

  function cancelEditTag() {
    setEditingTagId(null);
    setEditName("");
    setEditError("");
  }

  async function saveEditTag(id: number) {
    setEditError("");
    if (!editName.trim()) return;
    try {
      await update.mutateAsync({ id, name: editName.trim() });
      setEditingTagId(null);
      setEditName("");
    } catch (err) {
      setEditError(err instanceof Error ? err.message : t("common.error"));
    }
  }

  const columns = [
    {
      key: "name",
      header: t("admin.name"),
      align: "start" as const,
      className: "max-lg:min-w-0 w-full",
      render: (r: MockTag) => {
        if (editingTagId === r.id) {
          return (
            <input
              ref={editInputRef}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void saveEditTag(r.id);
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelEditTag();
                }
              }}
              className={INLINE_TABLE_EDIT_INPUT_CLASS}
            />
          );
        }
        return (
          <span className="inline-block text-orange-300">{r.name}</span>
        );
      },
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className:
        "max-lg:w-[1%] max-lg:min-w-[9.5rem] max-lg:px-2 lg:w-[28%] lg:min-w-[11rem] lg:whitespace-nowrap",
      render: (r: MockTag) => (
        <AdminCatalogTableActions
          isEditing={editingTagId === r.id}
          onSave={() => saveEditTag(r.id)}
          onCancel={cancelEditTag}
          onEdit={() => startEditTag(r)}
          onDelete={() => remove.mutate(r.id)}
          savePending={update.isPending}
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
        title={t("admin.createTagTitle")}
        submitLabel={t("admin.addTag")}
        onClose={() => setShowCreate(false)}
        onCreated={() => setShowCreate(false)}
        onCreate={async (name) => {
          await create.mutateAsync({ name });
        }}
        isPending={create.isPending}
      />
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.tags")}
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
            <span className="hidden lg:inline">{t("admin.addTag")}</span>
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
          placeholder={t("admin.tagsSearchPlaceholder")}
        />
        {editError && (
          <p className="mt-2 text-sm font-dana text-red-500">{editError}</p>
        )}
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${filteredTags.length}`}
      >
        <DataTable
          columns={columns}
          data={filteredTags}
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
