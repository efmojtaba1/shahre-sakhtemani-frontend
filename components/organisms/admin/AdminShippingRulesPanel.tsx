"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminCatalogTableActions } from "@/components/molecules/admin/AdminCatalogTableActions";
import { AdminShippingRuleCreatePanel } from "@/components/organisms/admin/AdminShippingRuleCreatePanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useAdminShippingRules,
  useDeleteShippingRule,
} from "@/hooks/queries/use-admin-catalog-crud";
import { filterCatalogBySearch } from "@/lib/admin-catalog-search";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
} from "@/lib/admin-user-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import type { MockShippingRule } from "@/data/mock-panel-data";
import { formatAmountDigits } from "@/lib/i18n/format";

export function AdminShippingRulesPanel() {
  const { t, locale } = useLocale();
  const { formatMoney, unitLabel } = useCurrency();
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const { data: rules = [], isLoading, isError, refetch } =
    useAdminShippingRules();
  const remove = useDeleteShippingRule();
  const [searchQuery, setSearchQuery] = useState("");
  const [formOverlay, setFormOverlay] = useState<
    null | { mode: "create" } | { mode: "edit"; rule: MockShippingRule }
  >(null);

  function openCreate() {
    setFormOverlay({ mode: "create" });
  }

  function openEdit(rule: MockShippingRule) {
    setFormOverlay({ mode: "edit", rule });
  }

  function closeForm() {
    setFormOverlay(null);
  }

  const filteredRules = useMemo(
    () =>
      filterCatalogBySearch(rules, searchQuery, (rule) =>
        [
          rule.name,
          String(rule.min_weight_grams ?? ""),
          String(rule.max_weight_grams ?? ""),
          String(rule.min_qty ?? ""),
          String(rule.max_qty ?? ""),
          String(rule.fee),
        ].join(" ")
      ),
    [rules, searchQuery]
  );

  const columns = useMemo(() => {
    const feeHeaderMobile: ReactNode = (
      <span className="lg:hidden">
        <span className="block leading-tight">{t("admin.catalog.shippingFee")}</span>
        <span className="mt-0.5 block text-[10px] font-normal leading-tight text-zinc-500 dark:text-gray-400">
          ({unitLabel})
        </span>
      </span>
    );

    return [
      {
        key: "name",
        header: t("admin.name"),
        align: "start" as const,
        className:
          "max-lg:w-[40%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-2 lg:w-[32%] lg:min-w-0 lg:max-w-[32%] lg:overflow-hidden lg:whitespace-nowrap lg:!ps-4",
        render: (r: MockShippingRule) => (
          <button
            type="button"
            onClick={() => openEdit(r)}
            title={r.name}
            className="block w-full min-w-0 cursor-pointer truncate text-start font-dana text-orange-300 hover:underline max-lg:text-xs lg:inline-block"
          >
            {r.name}
          </button>
        ),
      },
      {
        key: "weight",
        header: t("admin.catalog.weightRange"),
        align: "center" as const,
        className: "hidden lg:table-cell lg:w-[14%]",
        render: (r: MockShippingRule) => (
          <span dir="ltr" className="inline-block text-xs">
            {r.min_weight_grams ?? 0}–{r.max_weight_grams ?? "∞"} g
          </span>
        ),
      },
      {
        key: "qty",
        header: t("admin.catalog.qtyRange"),
        align: "center" as const,
        className: "hidden lg:table-cell lg:w-[14%]",
        render: (r: MockShippingRule) => (
          <span dir="ltr" className="inline-block text-xs">
            {r.min_qty ?? 1}–{r.max_qty ?? "∞"}
          </span>
        ),
      },
      {
        key: "fee",
        header: (
          <>
            {feeHeaderMobile}
            <span className="hidden lg:inline">{t("admin.catalog.shippingFee")}</span>
          </>
        ),
        align: "center" as const,
        className:
          "max-lg:w-[28%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1 lg:w-[14%]",
        render: (r: MockShippingRule) => (
          <>
            <span
              dir="ltr"
              className="inline-block tabular-nums max-lg:text-xs lg:hidden"
            >
              {formatAmountDigits(r.fee, locale)}
            </span>
            <span className="hidden lg:inline">{formatMoney(r.fee)}</span>
          </>
        ),
      },
      {
        key: "actions",
        header: t("common.actions"),
        align: "center" as const,
        className:
          "max-lg:w-[32%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:px-1 lg:w-[26%] lg:min-w-[11rem] lg:whitespace-nowrap lg:!pe-5",
        render: (r: MockShippingRule) => (
          <AdminCatalogTableActions
            isEditing={false}
            onSave={() => {}}
            onCancel={() => {}}
            onEdit={() => openEdit(r)}
            onDelete={() => remove.mutate(r.id)}
            stopRowClick
            fillColumn
            compactMobile
            buttonMobileClass="max-lg:px-1 max-lg:py-0.5 max-lg:text-[11px] max-lg:leading-tight"
          />
        ),
      },
    ];
  }, [t, locale, unitLabel, formatMoney, remove]);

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

  if (formOverlay) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminShippingRuleCreatePanel
          key={
            formOverlay.mode === "edit"
              ? `edit-${formOverlay.rule.id}`
              : "create"
          }
          rulesCount={rules.length}
          rule={formOverlay.mode === "edit" ? formOverlay.rule : undefined}
          onBack={closeForm}
          onCreated={closeForm}
        />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.catalog.shippingRules")}
        </h2>
        <button
          type="button"
          onClick={openCreate}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span>{t("admin.catalog.addRule")}</span>
        </button>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.catalog.shippingRulesSearchPlaceholder")}
        />
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${filteredRules.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredRules}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 w-full max-lg:table-fixed lg:table-fixed lg:min-w-[32rem] lg:[&_th:first-child]:!ps-4 lg:[&_td:first-child]:!ps-4 lg:[&_th:last-child]:!pe-5 lg:[&_td:last-child]:!pe-5"
          compact
        />
      </AdminListWithScrollbarRail>

      {returnTo ? (
        <div className="mt-auto shrink-0">
          <button
            type="button"
            onClick={() => router.push(returnTo)}
            className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
          >
            <AdminBackIcon />
            <span>
              {returnTo?.includes("/edit")
                ? t("admin.catalog.continueProductEdit")
                : t("admin.catalog.continueProductCreate")}
            </span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
