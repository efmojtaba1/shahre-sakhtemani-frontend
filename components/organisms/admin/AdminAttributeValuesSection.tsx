"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminCatalogTableActions } from "@/components/molecules/admin/AdminCatalogTableActions";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import { useAdminAttributeValuesCrud } from "@/hooks/queries/use-admin-catalog-crud";
import { isDuplicateAttributeValue } from "@/lib/admin-attribute-values";
import {
  focusInlineEditInput,
  INLINE_TABLE_EDIT_INPUT_CLASS,
} from "@/lib/admin-inline-edit";

interface AdminAttributeValuesSectionProps {
  attributeId: string;
}

export function AdminAttributeValuesSection({
  attributeId,
}: AdminAttributeValuesSectionProps) {
const { t, locale } = useLocale();
  const { data: values = [], isLoading, isError, refetch, update, remove } =
    useAdminAttributeValuesCrud(attributeId);

  const [editingValueId, setEditingValueId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editError, setEditError] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingValueId == null) return;
    focusInlineEditInput(editInputRef.current);
  }, [editingValueId]);

  const trimmedEditValue = editValue.trim();
  const isEditDuplicate = useMemo(
    () =>
      editingValueId != null &&
      isDuplicateAttributeValue(values, trimmedEditValue, editingValueId),
    [values, trimmedEditValue, editingValueId]
  );

  function startEdit(row: { id: number; value: string }) {
    setEditingValueId(row.id);
    setEditValue(row.value);
    setEditError("");
  }

  function cancelEdit() {
    setEditingValueId(null);
    setEditValue("");
    setEditError("");
  }

  async function saveEdit(id: number) {
    setEditError("");
    if (!trimmedEditValue) return;
    if (isEditDuplicate) {
      setEditError(t("admin.attributeValues.duplicate"));
      return;
    }
    try {
      await update.mutateAsync({ valueId: id, value: trimmedEditValue });
      cancelEdit();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : t("common.error"));
    }
  }

  const columns = [
    {
      key: "value",
      header: t("admin.attributeValues.value"),
      align: "center" as const,
      className: "max-lg:min-w-0 w-full max-lg:text-center",
      render: (r: { id: number; value: string }) => {
        if (editingValueId === r.id) {
          return (
            <input
              ref={editInputRef}
              value={editValue}
              onChange={(e) => {
                setEditValue(e.target.value);
                setEditError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void saveEdit(r.id);
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelEdit();
                }
              }}
              className={INLINE_TABLE_EDIT_INPUT_CLASS}
            />
          );
        }
        return ensureDigitsForLocale(r.value, locale);
      },
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className:
        "max-lg:w-[1%] max-lg:min-w-[9.5rem] max-lg:px-2 max-lg:text-center lg:w-[28%] lg:min-w-[11rem] lg:whitespace-nowrap",
      render: (r: { id: number; value: string }) => (
        <AdminCatalogTableActions
          isEditing={editingValueId === r.id}
          onSave={() => saveEdit(r.id)}
          onCancel={cancelEdit}
          onEdit={() => startEdit(r)}
          onDelete={() => remove.mutate(r.id)}
          savePending={update.isPending || isEditDuplicate}
          stopRowClick
          fillColumn
          compactMobile
        />
      ),
    },
  ];

  return (
    <PanelLoadState
      isLoading={isLoading}
      isError={isError}
      hasData={!isError}
      onRetry={() => refetch()}
      errorMessageKey="common.error"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        {editError && (
          <p className="shrink-0 text-sm font-dana text-red-500 text-center">
            {editError}
          </p>
        )}
        <AdminListWithScrollbarRail contentKey={`${attributeId}-${values.length}`}>
          <DataTable
            columns={columns}
            data={values}
            align="center"
            emptyMessage={t("common.noData")}
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
            tableClassName="min-w-0 lg:min-w-[32rem]"
          />
        </AdminListWithScrollbarRail>
      </div>
    </PanelLoadState>
  );
}
