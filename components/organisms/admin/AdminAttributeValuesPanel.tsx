"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminAttributeValueCreatePanel } from "@/components/organisms/admin/AdminAttributeValueCreatePanel";
import { AdminAttributeValuesSection } from "@/components/organisms/admin/AdminAttributeValuesSection";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import { useAdminAttributeValuesCrud } from "@/hooks/queries/use-admin-catalog-crud";
import { queryKeys } from "@/lib/query/keys";
import type { MockAttribute } from "@/data/mock-panel-data";
import { filterCatalogBySearch } from "@/lib/admin-catalog-search";
import { isDuplicateAttributeValue } from "@/lib/admin-attribute-values";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";

const CONTENT_RING_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row lg:rounded-2xl lg:border lg:border-gray-100 dark:lg:border-white/10";

const ATTRIBUTES_LIST_CLASS =
  "hidden min-h-0 w-full min-w-0 flex-col gap-2 overflow-hidden border-b border-gray-100 p-3 dark:border-white/10 lg:flex lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-e";

const VALUES_PANEL_CLASS =
  "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:p-3";

interface AdminAttributeValuesPanelProps {
  attributeId: string;
}

export function AdminAttributeValuesPanel({
  attributeId,
}: AdminAttributeValuesPanelProps) {
  const { t } = useLocale();
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [attrSearchQuery, setAttrSearchQuery] = useState("");

  const {
    data: attrs = [],
    isLoading: attrsLoading,
    isError: attrsError,
    refetch: refetchAttrs,
  } = useAdminCatalog<MockAttribute>(
    queryKeys.admin.attributes(),
    "/backend/admin/attributes"
  );

  const attribute = attrs.find((a) => String(a.id) === attributeId);
  const { data: values = [], create } = useAdminAttributeValuesCrud(attributeId);

  const filteredAttrs = useMemo(
    () =>
      filterCatalogBySearch(attrs, attrSearchQuery, (attr) =>
        [attr.name, String(attr.values_count)].join(" ")
      ),
    [attrs, attrSearchQuery]
  );

  function goBack() {
    router.push("/admin/attributes");
  }

  function selectAttribute(id: number) {
    if (String(id) === attributeId) return;
    setShowCreate(false);
    router.push(`/admin/attributes/${id}`);
  }

  if (attrsLoading) {
    return <p className="font-dana text-gray-500">{t("common.loading")}</p>;
  }

  if (attrsError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("common.error")}</p>
        <button
          type="button"
          onClick={() => refetchAttrs()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (!attribute) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-gray-500">{t("common.noData")}</p>
        <button
          type="button"
          onClick={goBack}
          className={ADMIN_USER_SECONDARY_ACTION_CLASS}
        >
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>
    );
  }

  if (showCreate) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminAttributeValueCreatePanel
          title={t("admin.attributeValues.createValueTitle", {
            name: attribute.name,
          })}
          submitLabel={t("admin.attributeValues.addValue")}
          onBack={() => setShowCreate(false)}
          onCreated={() => setShowCreate(false)}
          onCreate={async (value) => {
            await create.mutateAsync({ value });
          }}
          isPending={create.isPending}
          isDuplicate={(value) => isDuplicateAttributeValue(values, value)}
        />
      </div>
    );
  }

  return (
    <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h2 className="min-w-0 truncate font-morabba-medium text-lg text-zinc-700 dark:text-white">
          {t("admin.attributeValues.titleFor", { name: attribute.name })}
        </h2>
        <div className="flex shrink-0 items-center gap-2" dir="ltr">
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <Icon name="plus" className="h-4 w-4 shrink-0" />
            <span className="lg:hidden">{t("admin.attributeValues.newValue")}</span>
            <span className="hidden lg:inline">
              {t("admin.attributeValues.addValue")}
            </span>
          </button>
          <button
            type="button"
            onClick={goBack}
            className={ADMIN_USER_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.back")}</span>
          </button>
        </div>
      </div>

      <div className={CONTENT_RING_CLASS}>
        <div className={ATTRIBUTES_LIST_CLASS}>
          <p className="shrink-0 text-xs font-dana-demibold text-gray-500">
            {t("admin.attributes")}
          </p>
          <div className="shrink-0">
            <AdminPanelSearchBar
              value={attrSearchQuery}
              onChange={setAttrSearchQuery}
              placeholder={t("admin.attributesSearchPlaceholder")}
            />
          </div>
          <ul className="scroll-linear min-h-0 flex-1 space-y-0.5 overflow-y-auto lg:overscroll-contain">
            {filteredAttrs.map((attr) => {
              const active = String(attr.id) === attributeId;
              return (
                <li key={attr.id}>
                  <button
                    type="button"
                    onClick={() => selectAttribute(attr.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-sm font-dana transition-colors ${
                      active
                        ? "bg-orange-300/10 font-dana-demibold text-orange-300"
                        : "text-zinc-600 hover:bg-gray-50/80 hover:text-orange-300 dark:text-gray-200 dark:hover:bg-zinc-600/25"
                    }`}
                  >
                    <span className="min-w-0 truncate">{attr.name}</span>
                    <span className="shrink-0 tabular-nums text-xs text-gray-500">
                      {attr.values_count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={VALUES_PANEL_CLASS}>
          <AdminAttributeValuesSection attributeId={attributeId} />
        </div>
      </div>
    </div>
  );
}
