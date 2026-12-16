"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Icon } from "@/components/atoms/Icon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminDiscountCodeListFilters } from "@/components/molecules/admin/AdminDiscountCodeListFilters";
import { AdminDiscountCodeTableActions } from "@/components/molecules/admin/AdminDiscountCodeTableActions";
import { AdminDiscountCodeCreatePanel } from "@/components/organisms/admin/AdminDiscountCodeCreatePanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useAdminDiscountCodes,
  useDeleteDiscountCode,
} from "@/hooks/queries/use-admin-discount-codes";
import {
  filterDiscountCodes,
  listFilterToTypeStatus,
  type DiscountCodeListFilter,
} from "@/lib/admin-discount-code-search";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import type { MockDiscountCode } from "@/data/mock-panel-data";
import { getDiscountCodeDisplayStatus } from "@/lib/admin-discount-code-display";
import {
  formatAmountDigits,
  formatDateByLocale,
  formatTimeByLocale,
} from "@/lib/i18n/format";

export function AdminDiscountCodesListPanel() {
  const { t, locale, dir } = useLocale();
  const { formatMoney, formatMoneyNoUnit, convert, unitLabel } = useCurrency();
  const { data: codes = [], isLoading, isError, refetch } =
    useAdminDiscountCodes();
  const remove = useDeleteDiscountCode();
  const [searchQuery, setSearchQuery] = useState("");
  const [listFilter, setListFilter] = useState<DiscountCodeListFilter>("all");
  // فرم ایجاد/ویرایش بصورتOverlay محلی است؛ نباید به route جداگانه
  // (مانند /new که وجود ندارد) هدایت شود — همان الگوی سایر پنلها.
  const [formOverlay, setFormOverlay] = useState<MockDiscountCode | "create" | null>(null);

  const formatEndDate = useMemo(
    () => (isoDate: string) => formatDateByLocale(isoDate, locale),
    [locale]
  );

  const formatEndTime = useMemo(
    () => (isoDate: string) => formatTimeByLocale(isoDate, locale),
    [locale]
  );

  const formatValueForSearch = useMemo(
    () => (amount: number) => formatAmountDigits(convert(amount), locale),
    [convert, locale]
  );

  const filtered = useMemo(() => {
    const { typeFilter, statusFilter } = listFilterToTypeStatus(listFilter);
    return filterDiscountCodes(
      codes,
      searchQuery,
      statusFilter,
      typeFilter,
      formatEndDate,
      formatEndTime,
      formatValueForSearch
    );
  }, [
    codes,
    searchQuery,
    listFilter,
    formatEndDate,
    formatEndTime,
    formatValueForSearch,
  ]);

  const columns = useMemo(() => {
    const typeLabel = (type: MockDiscountCode["type"]) =>
      type === "percent"
        ? t("admin.discountCode.typePercent")
        : t("admin.discountCode.typeFixed");

    const valueHeaderMobile: ReactNode = (
      <span className="lg:hidden">
        <span className="block leading-tight">{t("admin.discountCode.value")}</span>
      </span>
    );

    return [
      {
        key: "code",
        header: t("admin.discountCode.code"),
        align: "center" as const,
        className:
          "max-lg:w-[22%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1 lg:w-[15%]",
        render: (r: MockDiscountCode) => (
          <button
            type="button"
            onClick={() => setFormOverlay(r)}
            title={r.code}
            className="mx-auto block min-w-0 max-w-full cursor-pointer truncate text-center font-dana text-orange-300 hover:underline lg:inline-block"
            dir="ltr"
          >
            {r.code}
          </button>
        ),
      },
      {
        key: "type",
        header: t("admin.discountCode.type"),
        align: "center" as const,
        className: "hidden lg:table-cell lg:w-[11%]",
        render: (r: MockDiscountCode) => (
          <span className="mx-auto block max-w-full truncate text-center">
            {typeLabel(r.type)}
          </span>
        ),
      },
      {
        key: "value",
        header: (
          <>
            {valueHeaderMobile}
            <span className="hidden lg:inline">{t("admin.discountCode.value")}</span>
          </>
        ),
        align: "center" as const,
        className:
          "max-lg:w-[15%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1 lg:w-[12%]",
        render: (r: MockDiscountCode) =>
          r.type === "percent" ? (
            // fa: علامت ٪ سمت چپ عدد · en: % سمت راست. dir=ltr روی flex تا
            // ترتیب DOM در صفحه RTL برعکس نشود.
            <span
              dir="ltr"
              className="inline-flex items-center justify-center gap-0.5 text-center tabular-nums"
            >
              {locale === "fa" ? (
                <>
                  <span>٪</span>
                  <span>{formatAmountDigits(r.value, locale)}</span>
                </>
              ) : (
                <>
                  <span>{formatAmountDigits(r.value, locale)}</span>
                  <span>%</span>
                </>
              )}
            </span>
          ) : (
            <>
              <span
                className="inline-block text-center lg:hidden"
                dir="ltr"
              >
                {formatAmountDigits(r.value, locale)}
              </span>
              <span className="hidden text-center lg:inline">
                {formatMoney(r.value)}
              </span>
            </>
          ),
      },
      {
        key: "min",
        // واحد پول در هدر داخل پرانتز — کنار مبلغ تکرار نمیشود (همان الگوی برداشت‌ها)
        header: `${t("admin.discountCode.minOrderShort")} (${unitLabel})`,
        align: "center" as const,
        className: "hidden lg:table-cell lg:w-[14%]",
        render: (r: MockDiscountCode) => (
          <span className="mx-auto block max-w-full truncate text-center">
            {formatMoneyNoUnit(r.min_order_amount)}
          </span>
        ),
      },
      {
        key: "dates",
        header: (
          <>
            <span className="lg:hidden">{t("admin.discountCode.validityShort")}</span>
            <span className="hidden lg:inline">{t("admin.discountCode.validity")}</span>
          </>
        ),
        align: "center" as const,
        className:
          "max-lg:w-[20%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:px-1 lg:w-[13%]",
        render: (r: MockDiscountCode) => (
          <div
            dir="ltr"
            className="mx-auto flex max-w-full flex-col items-center text-center tabular-nums"
            title={`${formatEndDate(r.ends_at)} ${formatEndTime(r.ends_at)}`}
          >
            <span className="leading-tight">
              {formatEndDate(r.ends_at)}
            </span>
            <span className="leading-tight text-gray-500 dark:text-gray-400">
              {formatEndTime(r.ends_at)}
            </span>
          </div>
        ),
      },
      {
        key: "status",
        header: t("admin.status"),
        align: "center" as const,
        className:
          "max-lg:w-[15%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:px-1 lg:w-[10%]",
        render: (r: MockDiscountCode) => {
          const displayStatus = getDiscountCodeDisplayStatus(r);
          return (
            <>
              <span className="flex justify-center max-lg:min-w-0 lg:hidden">
                <StatusBadge
                  status={displayStatus}
                  className="max-w-full truncate whitespace-nowrap px-1.5 py-0.5 text-[10px] leading-tight"
                />
              </span>
              <span className="hidden lg:inline-block lg:max-w-full lg:truncate lg:whitespace-nowrap">
                <StatusBadge
                  status={displayStatus}
                  className="max-w-full truncate whitespace-nowrap"
                />
              </span>
            </>
          );
        },
      },
      {
        key: "actions",
        header: t("common.actions"),
        align: "center" as const,
        className:
          "max-lg:w-[30%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:!ps-2.5 max-lg:!pe-5 lg:w-[28%] lg:min-w-[11rem] lg:whitespace-nowrap lg:!pe-5",
        render: (r: MockDiscountCode) => (
          <AdminDiscountCodeTableActions
            id={r.id}
            isActive={r.is_active}
            onDelete={() => remove.mutate(r.id)}
            onEdit={() => setFormOverlay(r)}
            stopRowClick
            compactMobile
          />
        ),
      },
    ];
  }, [t, locale, formatMoney, formatMoneyNoUnit, unitLabel, formatEndDate, formatEndTime, remove]);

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

  if (formOverlay) {
    const isCreate = formOverlay === "create";
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminDiscountCodeCreatePanel
          key={isCreate ? "create" : `edit-${(formOverlay as MockDiscountCode).id}`}
          existing={isCreate ? undefined : (formOverlay as MockDiscountCode)}
          onBack={() => setFormOverlay(null)}
          onSaved={() => setFormOverlay(null)}
        />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.discountCode.listTitle")}
        </h2>
        <button
          type="button"
          onClick={() => setFormOverlay("create")}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span>{t("admin.discountCode.createNav")}</span>
        </button>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.discountCode.searchPlaceholder")}
          inputClassName="max-lg:text-xs max-lg:placeholder:text-[11px] max-lg:leading-snug"
          trailing={
            <AdminDiscountCodeListFilters
              value={listFilter}
              onChange={setListFilter}
            />
          }
        />
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${listFilter}-${filtered.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filtered}
          // کلیک روی هر ردیف هم فرم ویرایش را باز می‌کند (مثل دکمهٔ ویرایش و خود کد)
          onRowClick={(r) => setFormOverlay(r)}
          emptyMessage={t("common.noData")}
          align="center"
          dir={dir}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 w-full max-lg:table-fixed max-lg:[&_th]:text-xs max-lg:[&_th:first-child]:!ps-2 max-lg:[&_td:first-child]:!ps-2 max-lg:[&_th:last-child]:!pe-5 max-lg:[&_td:last-child]:!pe-5 lg:min-w-0 lg:table-fixed lg:[&_th:first-child]:!ps-4 lg:[&_td:first-child]:!ps-4 lg:[&_th:last-child]:!pe-5 lg:[&_td:last-child]:!pe-5"
          compact
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
