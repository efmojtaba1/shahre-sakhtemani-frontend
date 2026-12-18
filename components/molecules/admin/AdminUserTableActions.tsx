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
import { useCurrentAdmin } from "@/hooks/queries/use-current-admin";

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
  /** رکورد مدیر ارشد — فقط خودِ مدیر ارشد می‌تواند ویرایشش کند */
  superAdminRow?: boolean;
  /** کلاس اضافه روی ردیف دکمه‌ها — مثلاً برای اسکوپ عرض ستون در یک پنل */
  rowClassName?: string;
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
  superAdminRow = false,
  rowClassName,
}: AdminUserTableActionsProps) {
  const { t } = useLocale();
  const updateStatus = useUpdateAdminUserStatus();
  const { userId: currentUserId, isSuperAdmin } = useCurrentAdmin();
  const systemAdmin = isSystemAdminAccount(role);
  const isSuperAdminRecord = superAdminRow || role === "super_admin";
  /** رکورد مدیر ارشد برای خودش — فقط «مشاهده» (متن کوتاه) */
  const isOwnSuperAdminRecord =
    isSuperAdminRecord && isSuperAdmin && currentUserId === userId;
  /**
   * ویرایش رکورد مدیر ارشد فقط توسط خودِ همان رکورد: حتی مدیر ارشد دیگر هم
   * دکمهٔ ویرایش ردیف دیگری را نمی‌بیند (بک‌اند با isSameUser ۴۰۳ می‌دهد).
   */
  const canEditSuperAdminRecord = !isSuperAdminRecord || isOwnSuperAdminRecord;
  /**
   * مدیر ارشد می‌تواند وضعیت یک «مدیر» را فعال/غیرفعال کند؛ رکورد خودِ مدیر
   * ارشد نه (بک‌اند هم ۴۰۳ می‌دهد).
   */
  const canManageSystemAdmin =
    isSuperAdmin && role === "admin" && !isSuperAdminRecord;
  const actions = availableUserStatusActions(accountStatus, role, {
    canManageSystemAdmin,
  });
  const buttonGrow = adminActionGrowClass(fillColumn);
  /** سایز و استایل دکمه‌ها مثل ستون عملیات سایر پنل‌ها (مثل فرم ویژگی‌ها):
      دسکتاپ استاندارد admin-action-btn، موبایل همان فشرده‌سازی compactMobile */
  const buttonMobileClass = fillColumn
    ? "max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight"
    : "";
  const buttonClass = [buttonGrow, buttonMobileClass].filter(Boolean).join(" ");

  // در فرم مشاهده، مدیر سیستم دکمهٔ وضعیت ندارد مگر مدیر ارشد که مدیر را
  // فعال/غیرفعال می‌کند.
  if (systemAdmin && variant === "detail" && !canManageSystemAdmin) {
    return null;
  }

  /* دکمهٔ ویرایش فقط در لیست؛ در جزئیات، دکمهٔ ویرایش کنار «بازگشت» است */
  const showEditButton =
    Boolean(onEdit) && variant === "list" && canEditSuperAdminRecord;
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
      className={`${adminTableActionsRowClass(fillColumn, fillColumn, true, buttonCount)}${rowClassName ? ` ${rowClassName}` : ""}`}
      onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
    >
      {showEditButton ? (
        <button
          type="button"
          onClick={(e) => {
            if (stopRowClick) e.stopPropagation();
            onEdit?.();
          }}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonClass}`}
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
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonClass}`}
        >
          {isSuperAdminRecord && !isOwnSuperAdminRecord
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
            className={`${adminActionClassForTargetStatus(status)} ${buttonClass}`}
          >
            {adminUserStatusActionLabel(status, t)}
          </button>
        );
      })}
    </div>
  );
}
