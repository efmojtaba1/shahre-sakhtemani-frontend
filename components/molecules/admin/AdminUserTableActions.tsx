"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import { useUpdateAdminUserStatus } from "@/hooks/queries/use-admin-users";
import {
  adminActionClassForTargetStatus,
  adminActionGrowClass,
  ADMIN_ACTION_NEUTRAL,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";
import {
  adminUserStatusActionLabel,
  availableUserStatusActions,
  isSystemAdminAccount,
  type AdminUserAccountStatus,
} from "@/lib/admin-user-status";

interface AdminUserTableActionsProps {
  userId: number;
  accountStatus: AdminUserAccountStatus;
  role: string;
  onError?: (message: string) => void;
  /** لیست: مشاهده؛ جزئیات: بدون دکمه برای مدیر سیستم */
  variant?: "list" | "detail";
  onView?: () => void;
  /** دکمهٔ «ویرایش» — باز کردن فرم ویرایش از ردیف لیست */
  onEdit?: () => void;
  stopRowClick?: boolean;
  fillColumn?: boolean;
}

export function AdminUserTableActions({
  userId,
  accountStatus,
  role,
  onError,
  variant = "list",
  onView,
  onEdit,
  stopRowClick = false,
  fillColumn = false,
}: AdminUserTableActionsProps) {
  const { t } = useLocale();
  const updateStatus = useUpdateAdminUserStatus();
  const systemAdmin = isSystemAdminAccount(role);
  const actions = availableUserStatusActions(accountStatus, role);
  const buttonGrow = adminActionGrowClass(fillColumn);
  const buttonMobileClass = fillColumn
    ? "max-lg:px-2 max-lg:py-1 max-lg:text-xs max-lg:leading-tight"
    : "";

  if (systemAdmin && variant === "detail") {
    return null;
  }

  /* دکمهٔ ویرایش فقط در لیست؛ در جزئیات، دکمهٔ ویرایش کنار «بازگشت» است */
  const showEditButton = Boolean(onEdit) && variant === "list";
  const buttonCount =
    (showEditButton ? 1 : 0) + (systemAdmin && variant === "list" ? 1 : 0) + actions.length;

  async function handleStatusChange(
    e: React.MouseEvent,
    status: AdminUserAccountStatus
  ) {
    if (stopRowClick) e.stopPropagation();
    if (updateStatus.isPending) return;

    try {
      await updateStatus.mutateAsync({ userId, status });
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (
        message.includes("system_admin_status_forbidden") ||
        message.includes("ban_admin_forbidden")
      ) {
        onError?.(t("admin.cannotChangeSystemAdminStatus"));
      } else {
        onError?.(t("common.error"));
      }
    }
  }

  return (
    <div
      className={adminTableActionsRowClass(fillColumn, fillColumn, true, buttonCount)}
      onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
    >
      {showEditButton ? (
        <button
          type="button"
          onClick={(e) => {
            if (stopRowClick) e.stopPropagation();
            onEdit?.();
          }}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass}`}
        >
          {t("common.edit")}
        </button>
      ) : null}
      {systemAdmin && variant === "list" ? (
        <button
          type="button"
          onClick={(e) => {
            if (stopRowClick) e.stopPropagation();
            onView?.();
          }}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass}`}
        >
          {role === "super_admin"
            ? t("admin.superAdminViewInfo")
            : t("common.view")}
        </button>
      ) : null}
      {actions.map((status) => {
        const disabled = updateStatus.isPending;

        return (
          <button
            key={status}
            type="button"
            disabled={disabled}
            onClick={(e) => handleStatusChange(e, status)}
            className={`${adminActionClassForTargetStatus(status)} ${buttonGrow} ${buttonMobileClass}`}
          >
            {adminUserStatusActionLabel(status, t)}
          </button>
        );
      })}
    </div>
  );
}
