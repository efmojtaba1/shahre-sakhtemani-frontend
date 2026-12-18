"use client";

import { AdminToggleLabel } from "@/components/molecules/admin/AdminToggleLabel";
import Link from "next/link";
import { useLocale } from "@/components/providers/LocaleProvider";
export type AdminSupplierListKind = "pending-requests" | "approved-partners";
import { useUpdateSupplierAccountActive } from "@/hooks/queries/use-admin-suppliers";
import {
  ADMIN_ACTION_NEUTRAL,
  adminActionClassForTargetStatus,
  adminActionGrowClass,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";

interface AdminSupplierTableActionsProps {
  supplierId: number;
  status: string;
  /** مسیر جزئیات — پیش‌فرض لیست درخواست‌ها */
  detailHref?: string;
  listKind?: AdminSupplierListKind;
  accountActive?: boolean;
  stopRowClick?: boolean;
  fillColumn?: boolean;
  /** ردیف عملیات در موبایل فشرده‌تر (بدون min-w-[11rem]) */
  compactMobile?: boolean;
  /** موبایل — چسباندن دکمه به لبه رینگ (justify-end) */
  mobileAlignEnd?: boolean;
  /** ویرایش اطلاعات همکار — فقط لیست همکاران این اکشن را می‌دهد */
  onEdit?: () => void;
}

export function AdminSupplierTableActions({
  supplierId,
  status,
  detailHref = `/admin/suppliers/${supplierId}`,
  listKind = "pending-requests",
  accountActive = true,
  stopRowClick = false,
  fillColumn = false,
  compactMobile = false,
  mobileAlignEnd = false,
  onEdit,
}: AdminSupplierTableActionsProps) {
  const { t } = useLocale();
  const updateAccount = useUpdateSupplierAccountActive();
  const isPartnersListDesktopCenter =
    fillColumn && listKind === "approved-partners";
  /* ترتیب و استایل دکمه‌ها مثل ستون عملیات فرم کاربران: ویرایش · مشاهده · عملیات وضعیت */
  const buttonGrow =
    fillColumn && compactMobile
      ? "lg:admin-action-btn--grow max-lg:admin-action-btn--shrink"
      : adminActionGrowClass(fillColumn);
  // در لیست همکاران همان فشرده‌سازی موبایل فرم کاربران اعمال می‌شود تا هندسهٔ
  // ستون عملیات دو فرم یکی باشد
  const buttonMobileClass =
    compactMobile || isPartnersListDesktopCenter
      ? "max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight"
      : "";
  // دقیقاً همان چیدمان ستون عملیات فرم کاربران
  const rowClass = isPartnersListDesktopCenter
    ? // متن دکمه‌ها هرگز دوخطی نشود (ستون عملیات باریک می‌شود ولی لیبل نمی‌شکند)
      `${adminTableActionsRowClass(true, true, true, 3)} lg:whitespace-nowrap`
    : mobileAlignEnd && compactMobile
      ? "flex w-full flex-wrap items-center justify-center gap-2 max-lg:justify-end max-lg:gap-1.5"
      : adminTableActionsRowClass(fillColumn, compactMobile);

  if (status === "approved" && listKind === "approved-partners") {
    return (
      <div
        className={rowClass}
        onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
      >
        {onEdit && (
          <button
            type="button"
            onClick={(e) => {
              if (stopRowClick) e.stopPropagation();
              onEdit();
            }}
            className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass}`}
          >
            {t("common.edit")}
          </button>
        )}
        <Link
          href={detailHref}
          onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass}`}
        >
          {t("common.view")}
        </Link>
        <button
          type="button"
          disabled={updateAccount.isPending}
          onClick={(e) => {
            if (stopRowClick) e.stopPropagation();
            updateAccount.mutate({
              id: supplierId,
              active: !accountActive,
            });
          }}
          className={`${adminActionClassForTargetStatus(
            accountActive ? "inactive" : "active"
          )} ${buttonGrow} ${buttonMobileClass}`}
        >
          <AdminToggleLabel
            active={accountActive}
            activeLabel={t("admin.userAction.deactivate")}
            inactiveLabel={t("admin.userAction.activate")}
          />
        </button>
      </div>
    );
  }

  if (status === "approved" || status === "pending") {
    return (
      <div
        className={rowClass}
        onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
      >
        <Link
          href={detailHref}
          onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass}`}
        >
          {t("common.view")}
        </Link>
      </div>
    );
  }

  return (
    <span
      className={
        fillColumn
          ? "block w-full text-center text-sm font-dana text-gray-400"
          : "text-gray-400"
      }
    >
      —
    </span>
  );
}
