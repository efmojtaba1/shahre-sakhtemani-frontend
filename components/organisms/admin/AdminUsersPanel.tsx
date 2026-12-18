"use client";

import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Icon } from "@/components/atoms/Icon";
import { AdminListExportActions } from "@/components/molecules/admin/AdminListExportActions";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminUserCreatePanel } from "@/components/organisms/admin/AdminUserCreatePanel";
import { AdminUserDetailPanel } from "@/components/organisms/admin/AdminUserDetailPanel";
import { AdminUserEditPanel } from "@/components/organisms/admin/AdminUserEditPanel";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import { useAdminRoles } from "@/hooks/queries/use-admin-roles";
import { queryKeys } from "@/lib/query/keys";
import { adminUserRoleLabel } from "@/lib/admin-user-display";
import {
  adminUserAccountStatusLabel,
  normalizeAdminUser,
  sortAdminUsersSystemAdminFirst,
} from "@/lib/admin-user-status";
import {
  filterAdminUsers,
  filterAdminUsersByStatus,
  type AdminUserStatusFilter,
} from "@/lib/admin-user-search";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminUserTableActions } from "@/components/molecules/admin/AdminUserTableActions";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import type { MockAdminUser } from "@/data/mock-panel-data";
import {
  downloadAdminTableListExcel,
  downloadAdminTableListPdf,
  openAdminTableListPrintPreview,
  type AdminTableListColumn,
} from "@/lib/admin-table-list-export";

/** دکمه‌های وضعیت — بیرون از لیست فیلتر نقش؛ کلیک دوباره فیلتر را برمی‌دارد */
const USER_STATUS_FILTERS: AdminUserStatusFilter[] = [
  "active",
  "inactive",
  "banned",
];

/** منوی موبایل وضعیت — «همه» فقط اینجا لازم است (دسکتاپ با کلیک دوباره ریست می‌شود) */
const USER_STATUS_FILTERS_MOBILE: AdminUserStatusFilter[] = [
  "all",
  ...USER_STATUS_FILTERS,
];

export function AdminUsersPanel() {
  const { t, locale, formatDateTime } = useLocale();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AdminUserStatusFilter>("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const { data: roles = [] } = useAdminRoles();
  const { data: rawUsers = [], isLoading, isError, refetch } = useAdminCatalog<MockAdminUser>(
    queryKeys.admin.users(),
    "/backend/admin/users"
  );

  const users = useMemo(
    () =>
      rawUsers.map((u) => {
        // بک‌اند شماره را در phone می‌فرستد، نه mobile؛ بدون این نگاشت ستون
        // شماره موبایل خالی می‌ماند.
        const phone = (u as MockAdminUser & { phone?: string }).phone;
        return normalizeAdminUser({ ...u, mobile: u.mobile ?? phone ?? "" });
      }),
    [rawUsers]
  );

  const roleFilterOptions = useMemo(
    () =>
      roles
        .filter((r) => r.name !== "super_admin")
        .map((r) => ({ id: r.name, label: r.label || adminUserRoleLabel(r.name, t) })),
    [roles, t]
  );

  const filteredUsers = useMemo(() => {
    const byStatus = filterAdminUsersByStatus(users, statusFilter);
    const searched = filterAdminUsers(
      byStatus,
      searchQuery,
      (role) => adminUserRoleLabel(role, t),
      (status) => adminUserAccountStatusLabel(status, t)
    );
    const byRole =
      roleFilter === "all" ? searched : searched.filter((u) => u.role === roleFilter);
    return sortAdminUsersSystemAdminFirst(byRole);
  }, [users, searchQuery, statusFilter, roleFilter, t]);

  function statusFilterLabel(filter: AdminUserStatusFilter): string {
    if (filter === "all") return t("admin.usersFilterAll");
    return adminUserAccountStatusLabel(filter, t);
  }

  const exportColumns = useMemo((): AdminTableListColumn<MockAdminUser>[] => {
    const roleLabel = (role: string) => adminUserRoleLabel(role, t);
    const statusLabel = (status: MockAdminUser["account_status"]) =>
      adminUserAccountStatusLabel(status, t);

    return [
      { header: t("admin.name"), value: (r) => r.name },
      { header: t("admin.mobile"), dir: "ltr", value: (r) => r.mobile ?? "—" },
      { header: t("admin.email"), dir: "ltr", value: (r) => r.email },
      {
        header: t("admin.locationsPanel.province"),
        value: (r) => r.province ?? "—",
      },
      {
        header: t("admin.locationsPanel.city"),
        value: (r) => r.city ?? "—",
      },
      {
        header: t("admin.role"),
        align: "center",
        value: (r) => roleLabel(r.role),
      },
      {
        header: t("admin.status"),
        align: "center",
        value: (r) => statusLabel(r.account_status),
      },
    ];
  }, [t]);

  const exportLabels = useMemo(() => {
    const metaLine = t("admin.printUsersAt", {
      date: formatDateTime(new Date()),
    });
    return {
      title: t("admin.printUsersTitle"),
      metaLine,
      empty: t("common.noData"),
      printNow: t("admin.printProductsNow"),
      previewHint: t("admin.printProductsPreviewHint"),
    };
  }, [t, formatDateTime]);

  const exportDisabled = filteredUsers.length === 0;

  async function handleExportPdf() {
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      await downloadAdminTableListPdf(
        filteredUsers,
        exportColumns,
        exportLabels,
        locale,
        `users-${stamp}.pdf`
      );
    } catch (err) {
      console.error(err);
      toast.error(t("admin.exportProductsPdfError"));
    }
  }

  function handleExportExcel() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadAdminTableListExcel(
      filteredUsers,
      exportColumns,
      exportLabels,
      `users-${stamp}.xlsx`
    );
  }

  function handlePrintList() {
    openAdminTableListPrintPreview(
      filteredUsers,
      exportColumns,
      exportLabels,
      locale
    );
  }

  const columns = [
    {
      key: "name",
      header: t("admin.name"),
      align: "start" as const,
      className: "max-w-0 w-[34%] max-lg:px-2 lg:max-w-none lg:w-auto",
      render: (r: MockAdminUser) => (
        <span className="block truncate text-orange-300" title={r.name}>
          {r.name}
        </span>
      ),
    },
    {
      key: "mobile",
      header: t("admin.mobile"),
      align: "left" as const,
      className: "hidden whitespace-nowrap lg:table-cell",
      render: (r: MockAdminUser) => (
        <span dir="ltr" className="tabular-nums">
          {r.mobile ? formatMobileForDisplay(r.mobile, locale) : "—"}
        </span>
      ),
    },
    {
      key: "role",
      header: t("admin.role"),
      align: "center" as const,
      // نقش تک‌خطی — هرگز به خط دوم نمیشکند
      className: "hidden whitespace-nowrap lg:table-cell",
      render: (r: MockAdminUser) => adminUserRoleLabel(r.role, t),
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className: "max-lg:px-2",
      render: (r: MockAdminUser) => (
        <StatusBadge status={r.account_status} />
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className: "max-lg:px-2 max-lg:overflow-hidden",
      render: (r: MockAdminUser) => (
        <AdminUserTableActions
          userId={r.id}
          accountStatus={r.account_status}
          role={r.role}
          superAdminRow={r.role === "super_admin"}
          variant="list"
          onView={() => setSelectedUserId(r.id)}
          onEdit={() => {
            setSelectedUserId(null);
            setEditingUserId(r.id);
          }}
          stopRowClick
          fillColumn
          // عرض ستون عملیات این پنل کمی باریک‌تر — کلاس اسکوپ در globals.css
          rowClassName="admin-users-actions-row"
        />
      ),
    },
  ];

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("admin.usersLoadError")}</p>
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

  const showDetail = selectedUserId != null;

  if (showCreate) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminUserCreatePanel
          onBack={() => setShowCreate(false)}
          onCreated={() => setShowCreate(false)}
        />
      </div>
    );
  }

  if (editingUserId != null) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminUserEditPanel
          userId={editingUserId}
          onBack={() => setEditingUserId(null)}
          onSaved={() => {
            setEditingUserId(null);
            refetch();
          }}
        />
      </div>
    );
  }

  if (showDetail) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminUserDetailPanel
          userId={selectedUserId}
          onBack={() => setSelectedUserId(null)}
        />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} admin-users-ui`}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
              {t("admin.users")}
            </h2>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <AdminListExportActions
              disabled={exportDisabled}
              onPrint={handlePrintList}
              onExportPdf={handleExportPdf}
              onExportExcel={handleExportExcel}
              printAriaLabel={t("admin.printUsersList")}
            />
            <button
              type="button"
              onClick={() => {
                setSelectedUserId(null);
                setShowCreate(true);
              }}
              className={ADMIN_SECONDARY_ACTION_CLASS}
            >
              <Icon name="plus" className="h-4 w-4 shrink-0" />
              <span>{t("admin.addUser")}</span>
            </button>
          </div>
        </div>
        <div className="shrink-0">
          <AdminPanelSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={t("admin.usersSearchPlaceholder")}
            placeholderMobile={t("admin.usersSearchPlaceholderShort")}
            trailing={
              <>
                {/* فیلتر وضعیت فقط دسکتاپ — در موبایل دراپ‌داون آن لازم نیست */}
                <div className="max-lg:hidden">
                  <AdminPanelSearchStatusFilters
                    filters={USER_STATUS_FILTERS}
                    value={statusFilter}
                    onChange={(f) =>
                      setStatusFilter(f === statusFilter ? "all" : f)
                    }
                    getLabel={statusFilterLabel}
                    ariaLabel={t("admin.usersStatusFilter")}
                    mobileFilters={USER_STATUS_FILTERS_MOBILE}
                  />
                </div>
                <AdminPanelSearchStatusFilters
                  filters={["all", ...roleFilterOptions.map((r) => r.id)] as string[]}
                  value={roleFilter}
                  onChange={(v) => setRoleFilter(v)}
                  getLabel={(f) => {
                    if (f === "all") return t("admin.usersFilterAll");
                    const opt = roleFilterOptions.find((r) => r.id === f);
                    return opt ? opt.label : f;
                  }}
                  ariaLabel={t("admin.usersRoleFilter")}
                  variant="dropdown"
                />
              </>
            }
          />
        </div>
        <AdminListWithScrollbarRail
          contentKey={`${searchQuery}-${statusFilter}-${roleFilter}-${filteredUsers.length}`}
          snapOnMobile
        >
          <DataTable
            columns={columns}
            data={filteredUsers}
            emptyMessage={t("common.noData")}
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
            tableClassName="min-w-0 lg:min-w-[32rem]"
            onRowClick={(row) => setSelectedUserId(row.id)}
          />
        </AdminListWithScrollbarRail>
    </div>
  );
}
