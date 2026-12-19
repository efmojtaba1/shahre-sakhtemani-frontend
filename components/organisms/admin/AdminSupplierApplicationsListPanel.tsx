"use client";

import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { Icon } from "@/components/atoms/Icon";
import { AdminListExportActions } from "@/components/molecules/admin/AdminListExportActions";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminSupplierCreatePanel } from "@/components/organisms/admin/AdminSupplierCreatePanel";
import { AdminSupplierEditPanel } from "@/components/organisms/admin/AdminSupplierEditPanel";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminSupplierTableActions } from "@/components/molecules/admin/AdminSupplierTableActions";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { useAdminSuppliers } from "@/hooks/queries/use-admin-suppliers";
import { useAdminRoles } from "@/hooks/queries/use-admin-roles";
import {
  adminUserAccountStatusLabel,
  type AdminUserAccountStatus,
} from "@/lib/admin-user-status";
import {
  filterAdminPartnersByAccountStatus,
  filterAdminSuppliers,
  filterAdminSuppliersByStatus,
  type AdminPartnerAccountStatusFilter,
} from "@/lib/admin-supplier-search";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import type { MockSupplierApplication } from "@/data/mock-panel-data";
import {
  isSupplierAccountActive,
  supplierApplicationDisplayStatus,
} from "@/lib/admin-supplier-display";
import {
  downloadAdminTableListExcel,
  downloadAdminTableListPdf,
  openAdminTableListPrintPreview,
  type AdminTableListColumn,
} from "@/lib/admin-table-list-export";

import type { AdminSupplierListKind } from "@/components/molecules/admin/AdminSupplierTableActions";

export type { AdminSupplierListKind };

const PARTNER_ACCOUNT_STATUS_FILTERS: AdminPartnerAccountStatusFilter[] = [
  "active",
  "inactive",
];

/** موبایل — عرض یکسان زمینه فعالیت، وضعیت، عملیات (۵۸٪ ÷ ۳) */
const PENDING_MOBILE_TRIPLE_COL =
  "max-lg:w-[19.33%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:text-center";

/** موبایل — padding یکسان بین ستون‌ها؛ لبه نام و عملیات از رینگ */
const PENDING_REQUESTS_TABLE_CLASS =
  "min-w-0 w-full max-lg:table-fixed lg:min-w-[32rem] lg:table-fixed max-lg:[&_th]:!px-1.5 max-lg:[&_td]:!px-1.5 max-lg:[&_th:first-child]:!ps-2 max-lg:[&_td:first-child]:!ps-2 max-lg:[&_th:last-child]:!pe-2 max-lg:[&_td:last-child]:!pe-2";

/** دسکتاپ — فاصله لبه نام/عملیات از رینگ فرم و عرض ستون‌ها برای دکمه‌ها */
const PARTNERS_TABLE_CLASS =
  "min-w-0 w-full max-lg:table-fixed lg:min-w-0 lg:table-fixed lg:[&_th:first-child]:!ps-4 lg:[&_td:first-child]:!ps-4 lg:[&_th:last-child]:!pe-5 lg:[&_td:last-child]:!pe-5";

interface AdminSupplierApplicationsListPanelProps {
  kind: AdminSupplierListKind;
  /** نمایش دکمه ثبت همکار (لیست همکاران) */
  showCreateButton?: boolean;
}

/**
 * لیست درخواست‌های همکاری (pending) یا لیست همکاران تأییدشده (approved)
 */
export function AdminSupplierApplicationsListPanel({
  kind,
  showCreateButton: showCreateButtonProp,
}: AdminSupplierApplicationsListPanelProps) {
  const { t, locale, formatDate, formatDateTime } = useLocale();
  const [searchQuery, setSearchQuery] = useState("");
  const [partnerAccountFilter, setPartnerAccountFilter] =
    useState<AdminPartnerAccountStatusFilter>("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  /** شناسهٔ همکاری که فرم ویرایشش باز است */
  const [editingSupplierId, setEditingSupplierId] = useState<number | null>(null);
  const { data: apps = [], isLoading } = useAdminSuppliers();
  const { data: roles = [] } = useAdminRoles();

  /**
   * نقش‌های قابل انتخاب در فیلتر — کاربر عادی و مدیر حذف می‌شوند:
   * کاربران عادی در بخش «کاربران» دیده می‌شوند و مدیر نقش همکاری نیست.
   */
  const roleFilterOptions = useMemo(
    () =>
      roles
        .filter(
          (r) =>
            !["admin", "super_admin", "customer", "user"].includes(r.name)
        )
        .map((r) => r.label),
    [roles]
  );

  const listStatusFilter = kind === "pending-requests" ? "pending" : "approved";
  const listBasePath =
    kind === "pending-requests"
      ? "/admin/suppliers"
      : "/admin/suppliers/partners";
  const titleKey =
    kind === "pending-requests"
      ? "dashboard.nav.suppliers"
      : "dashboard.nav.partnersList";
  const searchPlaceholderKey =
    kind === "pending-requests"
      ? "admin.suppliersSearchPlaceholder"
      : "admin.partnersSearchPlaceholder";
  const showCreateButton = showCreateButtonProp ?? kind === "pending-requests";

  const filteredApps = useMemo(() => {
    const byListStatus = filterAdminSuppliersByStatus(apps, listStatusFilter);
    const byAccount =
      kind === "approved-partners"
        ? filterAdminPartnersByAccountStatus(
            byListStatus,
            partnerAccountFilter
          )
        : byListStatus;
    return filterAdminSuppliers(byAccount, searchQuery).filter((row) => {
      if (roleFilter === "all") return true;
      const rowRole = (row.cooperation_role ?? "").trim();
      return rowRole === roleFilter;
    });
  }, [apps, searchQuery, listStatusFilter, kind, partnerAccountFilter, roleFilter]);

  function partnerAccountFilterLabel(
    filter: AdminPartnerAccountStatusFilter
  ): string {
    if (filter === "all") return t("admin.partnersFilterAll");
    return adminUserAccountStatusLabel(filter as AdminUserAccountStatus, t);
  }

  const isPartnersList = kind === "approved-partners";

  const partnerExportColumns = useMemo((): AdminTableListColumn<MockSupplierApplication>[] => {
    const statusLabel = (row: MockSupplierApplication) => {
      const key = `status.${supplierApplicationDisplayStatus(row)}`;
      const label = t(key);
      return label !== key ? label : supplierApplicationDisplayStatus(row);
    };

    return [
      { header: t("admin.name"), value: (r) => r.full_name },
      { header: t("admin.shopName"), value: (r) => r.shop_name },
      {
        header: t("admin.activityField"),
        value: (r) => r.cooperation_role?.trim() || "—",
      },
      {
        header: t("admin.status"),
        align: "center",
        value: statusLabel,
      },
    ];
  }, [t]);

  const partnerExportLabels = useMemo(() => {
    const metaLine = t("admin.printPartnersAt", {
      date: formatDateTime(new Date()),
    });
    return {
      title: t("admin.printPartnersTitle"),
      metaLine,
      empty: t("common.noData"),
      printNow: t("admin.printProductsNow"),
      previewHint: t("admin.printProductsPreviewHint"),
    };
  }, [t, formatDateTime]);

  const exportDisabled = filteredApps.length === 0;

  async function handleExportPdf() {
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      await downloadAdminTableListPdf(
        filteredApps,
        partnerExportColumns,
        partnerExportLabels,
        locale,
        `partners-${stamp}.pdf`
      );
    } catch (err) {
      console.error(err);
      toast.error(t("admin.exportProductsPdfError"));
    }
  }

  function handleExportExcel() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadAdminTableListExcel(
      filteredApps,
      partnerExportColumns,
      partnerExportLabels,
      `partners-${stamp}.xlsx`
    );
  }

  function handlePrintList() {
    openAdminTableListPrintPreview(
      filteredApps,
      partnerExportColumns,
      partnerExportLabels,
      locale
    );
  }

  const columns = useMemo(() => {
    const isPendingList = kind === "pending-requests";

    const activityCell = (row: MockSupplierApplication) => {
      const activity = row.cooperation_role?.trim() || "—";
      return (
        <span
          className="inline-block max-lg:mx-auto max-lg:block max-lg:min-w-0 max-lg:text-center max-lg:text-xs max-lg:leading-snug max-lg:whitespace-normal max-lg:break-words lg:block lg:max-w-full lg:truncate lg:whitespace-nowrap"
          title={activity !== "—" ? activity : undefined}
        >
          {activity}
        </span>
      );
    };

    const base: {
      key: string;
      header: string;
      align: "start" | "center";
      className?: string;
      render: (row: MockSupplierApplication) => ReactNode;
    }[] = [
      {
        key: "name",
        header: t("admin.name"),
        align: "start",
        className: isPendingList
          ? "max-lg:w-[42%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap lg:w-[23%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap"
          : `max-w-0 w-[30%] max-lg:w-[26%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-2 lg:min-w-0 lg:max-w-none lg:overflow-hidden lg:whitespace-nowrap ${
              isPartnersList ? "lg:w-auto" : "lg:w-[18%]"
            }`,
        render: (row) => (
          <Link
            href={`${listBasePath}/${row.id}`}
            className="block min-w-0 truncate whitespace-nowrap text-orange-300 hover:underline max-lg:text-xs"
            title={row.full_name}
            onClick={(e) => e.stopPropagation()}
          >
            {row.full_name}
          </Link>
        ),
      },
      {
        key: "shop",
        header: t("admin.shopName"),
        align: "start",
        className: isPendingList
          ? "hidden lg:table-cell lg:w-[17%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:px-3"
          : `hidden lg:table-cell lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:px-2 ${
              isPartnersList ? "lg:w-auto" : "lg:w-[15%]"
            }`,
        render: (row) => (
          <span
            className="block min-w-0 truncate whitespace-nowrap"
            title={row.shop_name}
          >
            {row.shop_name}
          </span>
        ),
      },
      {
        key: "mobile",
        header: t("admin.mobile"),
        align: "center",
        // شماره موبایل فقط در دسکتاپ؛ تک‌خطی با ارقام هم‌عرض
        className: `hidden lg:table-cell lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:text-center ${
          isPartnersList ? "lg:w-[7.5rem] lg:!px-2" : "lg:w-[12%]"
        }`,
        render: (row) => (
          <span dir="ltr" className="inline-block whitespace-nowrap tabular-nums">
            {row.mobile ? formatMobileForDisplay(row.mobile, locale) : "—"}
          </span>
        ),
      },
    ];

    base.push({
      key: "cooperation",
      header: t("admin.activityField"),
      align: isPendingList || isPartnersList ? "center" : "start",
      className: isPendingList
        ? `${PENDING_MOBILE_TRIPLE_COL} lg:w-[10%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:text-center`
        : `max-lg:w-[22%] max-lg:min-w-0 max-lg:px-1.5 max-lg:text-center lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap ${
            isPartnersList ? "lg:w-[6.5rem] lg:!px-2" : "lg:w-[16%]"
          }`,
      render: (row) => activityCell(row),
    });

    // تاریخ درخواست — فقط لیست درخواست‌های همکاری؛ روی موبایل جا نمی‌شود و
    // مثل ستون نام فروشگاه فقط در دسکتاپ نمایش داده می‌شود.
    if (isPendingList) {
      base.push({
        key: "requestDate",
        header: t("admin.requestDate"),
        align: "center",
        className:
          "hidden lg:table-cell lg:w-[11%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:text-center",
        render: (row) => (
          <span
            dir="ltr"
            className="inline-block whitespace-nowrap tabular-nums"
          >
            {row.created_at ? formatDate(row.created_at) : "—"}
          </span>
        ),
      });
    }

    base.push(
      {
        key: "status",
        header: t("admin.status"),
        align: "center",
        className: isPendingList
          ? `${PENDING_MOBILE_TRIPLE_COL} max-lg:whitespace-nowrap lg:w-[12%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap`
          : kind === "approved-partners"
            ? "max-lg:w-[12%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:whitespace-nowrap max-lg:px-1.5 lg:w-[5.5rem] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:!px-1.5"
            : "max-lg:px-2 max-lg:whitespace-nowrap",
        render: (row) => {
          const displayStatus = supplierApplicationDisplayStatus(row);
          const badgeStatus =
            displayStatus === "approved" ? "active" : displayStatus;
          return (
            <>
              <span className="flex justify-center max-lg:min-w-0 lg:hidden">
                <StatusBadge
                  status={badgeStatus}
                  label={
                    displayStatus === "approved"
                      ? t("status.active")
                      : displayStatus === "inactive"
                        ? t("status.inactive")
                        : undefined
                  }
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
        align: "center",
        className: isPendingList
          ? `${PENDING_MOBILE_TRIPLE_COL} lg:w-[14%] lg:min-w-0 lg:overflow-hidden`
          : kind === "approved-partners"
            ? "max-lg:w-[40%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:!ps-2 max-lg:!pe-5 lg:w-[17.75rem] lg:whitespace-nowrap lg:!ps-2"
            : "max-lg:px-2 max-lg:overflow-hidden",
        render: (row) => (
          <AdminSupplierTableActions
            supplierId={row.id}
            status={row.status}
            detailHref={`${listBasePath}/${row.id}`}
            listKind={kind}
            accountActive={isSupplierAccountActive(row)}
            stopRowClick
            fillColumn={kind === "approved-partners"}
            compactMobile={kind === "approved-partners" || isPendingList}
            mobileAlignEnd={false}
            onEdit={
              kind === "approved-partners"
                ? () => setEditingSupplierId(row.id)
                : undefined
            }
          />
        ),
      }
    );

    return base;
  }, [kind, isPartnersList, listBasePath, t, formatDate, locale]);

  if (isLoading) {
    return (
      <AdminPanelLoading />
    );
  }

  if (showCreateButton && showCreate) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminSupplierCreatePanel
          onBack={() => setShowCreate(false)}
          onCreated={() => setShowCreate(false)}
        />
      </div>
    );
  }

  if (editingSupplierId !== null) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminSupplierEditPanel
          supplierId={editingSupplierId}
          onBack={() => setEditingSupplierId(null)}
          onSaved={() => setEditingSupplierId(null)}
        />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t(titleKey)}
          </h2>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isPartnersList && (
            <AdminListExportActions
              disabled={exportDisabled}
              onPrint={handlePrintList}
              onExportPdf={handleExportPdf}
              onExportExcel={handleExportExcel}
              printAriaLabel={t("admin.printPartnersList")}
            />
          )}
          {/* ثبت همکار در هر دو لیست (درخواست‌ها و همکاران) — دکمهٔ ایجاد در
              لیست همکاران هم مثل لیست کاربران لازم است. */}
          {showCreateButton && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className={ADMIN_SECONDARY_ACTION_CLASS}
            >
              <Icon name="plus" className="h-4 w-4 shrink-0" />
              <span>{t("admin.addSupplier")}</span>
            </button>
          )}
        </div>
      </div>
      {/* مثل فرم کاربران: فقط نوار جستجو، بدون خط «در حال بروزرسانی» — با تغییر
          وضعیت همکار هیچ چیزی ظاهر/ناپدید نمی‌شود و لیست جابجا نمی‌شود */}
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t(searchPlaceholderKey)}
          trailing={
            kind === "approved-partners" ? (
              <>
                <AdminPanelSearchStatusFilters
                  filters={PARTNER_ACCOUNT_STATUS_FILTERS}
                  value={partnerAccountFilter}
                  onChange={(f) =>
                    setPartnerAccountFilter(
                      f === partnerAccountFilter ? "all" : f
                    )
                  }
                  getLabel={partnerAccountFilterLabel}
                  ariaLabel={t("admin.partnersStatusFilter")}
                />
                <AdminPanelSearchStatusFilters
                  filters={["all", ...roleFilterOptions] as string[]}
                  value={roleFilter}
                  onChange={(v) => setRoleFilter(v)}
                  getLabel={(f) =>
                    f === "all" ? t("admin.partnersFilterAll") : f
                  }
                  ariaLabel={t("admin.partnersRoleFilter")}
                  variant="dropdown"
                />
              </>
            ) : undefined
          }
        />
      </div>
      <AdminListWithScrollbarRail
        contentKey={`${kind}-${searchQuery}-${partnerAccountFilter}-${filteredApps.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredApps}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName={
            kind === "pending-requests"
              ? PENDING_REQUESTS_TABLE_CLASS
              : kind === "approved-partners"
                ? `${PARTNERS_TABLE_CLASS} max-lg:table-fixed`
                : "min-w-0 w-full lg:min-w-[32rem]"
          }
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
